"""Tải lên và dịch file chạy nền. Mỗi SHA-256 chỉ được gửi job dịch một lần."""
import logging
import threading
import time
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

from .db import now
from .errors import APIError
from .estimator import DEFAULT_SPECS
from .extractor import extract

log = logging.getLogger(__name__)
_locks = defaultdict(threading.Lock)


def apply_cache(db, pid, cached):
    status = "needs_dwg_inputs" if cached["ext"] == "dwg" else "ready"
    extraction = cached["extraction"] or {}
    specs = dict(DEFAULT_SPECS)
    if area := extraction.get("quantities", {}).get("floor_area_m2"):
        specs["area_m2"] = area
    if extraction.get("floors"):
        specs["floors"] = min(10, extraction["floors"])
    db.update("projects", pid, baseline_specs=specs, status=status, urn=cached["urn"], viewables=cached["viewables"],
              default_viewable_guid=cached["default_viewable_guid"], extraction=cached["extraction"],
              elements=cached["elements"], progress_pct=100, step_label="Sẵn sàng", error_message=None)


def cached_for(db, sha):
    return db.one("SELECT * FROM translation_cache WHERE sha256=?", sha)


def process(db, aps, pid):
    project = db.project(pid)
    sha, ext = project["sha256"], project["source_type"]

    def step(status, pct, label):
        db.update("projects", pid, status=status, progress_pct=pct, step_label=label, error_message=None)

    with _locks[sha]:
        try:
            if cached := cached_for(db, sha):
                return apply_cache(db, pid, cached)
            urn = project["urn"]
            if not urn:
                step("uploading", 5, "1/3 Đang tải file lên Autodesk")
                urn = aps.upload(Path(project["file_path"]), f"{sha}.{ext}")
                db.update("projects", pid, urn=urn)
            step("translating", 30, "2/3 Đang dựng mô hình (file Revit lớn có thể mất vài phút)")
            manifest = aps.manifest(urn)
            if not manifest or manifest.get("status") in ("failed", "timeout"):
                kind = "complex" if ext == "rvt" else "simple"
                month = datetime.now(timezone.utc).strftime("%Y-%m")
                # đếm trước khi gửi để không đếm thiếu khi job lỗi
                db.run("INSERT INTO quota VALUES(?,?,1) ON CONFLICT(month,kind) DO UPDATE SET used=used+1",
                       month, kind)
                aps.start_job(urn)
                manifest = aps.manifest(urn)
            deadline = time.time() + 3600
            while (manifest or {}).get("status") != "success":
                if (manifest or {}).get("status") in ("failed", "timeout"):
                    raise APIError(500, "TRANSLATION_FAILED",
                                   "Autodesk không dịch được file. File có thể hỏng hoặc phiên bản chưa hỗ trợ.")
                if time.time() > deadline:
                    raise APIError(500, "APS_TIMEOUT", "Dịch file quá lâu. Hãy bấm Thử lại.")
                time.sleep(5)
                manifest = aps.manifest(urn)
            step("translating", 80, "3/3 Đang đọc khối lượng cấu kiện")
            meta = aps.fetch_metadata(urn, ext)
            data = extract(meta["tree"], meta["props"]) if ext == "rvt" else None
            elements = data.pop("elements") if data else {}
            db.insert("translation_cache", sha256=sha, ext=ext, urn=urn, viewables=meta["viewables"],
                      default_viewable_guid=meta["default_guid"], extraction=data, elements=elements,
                      created_at=now())
            apply_cache(db, pid, cached_for(db, sha))
        except Exception as exc:
            log.exception("Xử lý dự án %s thất bại", pid)
            message = exc.message if isinstance(exc, APIError) else "Có lỗi khi xử lý file. Hãy bấm Thử lại."
            db.update("projects", pid, status="error", error_message=message)
