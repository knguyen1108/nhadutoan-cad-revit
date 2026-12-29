import hashlib
import os
import tempfile
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, File, Form, Request, UploadFile

from .. import estimator, sample, service, translation
from ..db import new_id, now
from ..errors import APIError
from ..schemas import BaselineSpecs, DwgInputs

router = APIRouter(prefix="/projects")


def detail(db, pid):
    p = db.project(pid)
    specs = service.specs_for(p) if p["source_type"] != "dwg" or p["dwg_inputs"] else None
    keys = ("id", "name", "source_type", "status", "urn", "default_viewable_guid", "dwg_inputs",
            "created_at", "error_message")
    return {**{k: p[k] for k in keys}, "viewables": p["viewables"] or [], "baseline_specs": specs,
            "extraction_summary": p["extraction"]}


def create(db, name, source_type, status, **extra):
    pid = new_id("p")
    db.insert("projects", id=pid, name=name, source_type=source_type, status=status, created_at=now(), **extra)
    return pid


@router.get("")
def list_projects(request: Request):
    db = request.app.state.db
    out = []
    for p in db.all("SELECT * FROM projects ORDER BY created_at DESC, rowid DESC"):
        kpis = service.build(db, p)["kpis"] if p["status"] == "ready" else {}
        out.append({**{k: p[k] for k in ("id", "name", "source_type", "status", "created_at")},
                    "total_cost": kpis.get("total_cost"), "total_weeks": kpis.get("total_weeks")})
    return out


@router.post("/sample", status_code=201)
def create_sample(request: Request):
    db = request.app.state.db
    pid = create(db, sample.NAME, "sample", "ready", elements=sample.ELEMENTS, default_viewable_guid="sample",
                 baseline_specs=estimator.DEFAULT_SPECS)
    return detail(db, pid)


@router.post("/upload", status_code=201)
def upload(request: Request, tasks: BackgroundTasks, file: UploadFile = File(...), name: str = Form(None)):
    db, aps, settings = request.app.state.db, request.app.state.aps, request.app.state.settings
    filename = Path((file.filename or "").replace("\\", "/")).name
    ext = filename.rsplit(".", 1)[-1].lower()
    if ext not in ("rvt", "dwg"):
        raise APIError(400, "UNSUPPORTED_FILE", "Chỉ hỗ trợ file .rvt hoặc .dwg.")
    folder = settings.data_dir / "uploads"
    folder.mkdir(parents=True, exist_ok=True)
    digest, size = hashlib.sha256(), 0
    fd, tmp = tempfile.mkstemp(dir=folder)
    try:
        with os.fdopen(fd, "wb") as out:
            while chunk := file.file.read(1024 * 1024):
                size += len(chunk)
                if size > settings.max_upload:
                    raise APIError(400, "FILE_TOO_LARGE", "File vượt quá 500MB.")
                digest.update(chunk)
                out.write(chunk)
        if not size:
            raise APIError(400, "EMPTY_FILE", "File rỗng.")
        sha = digest.hexdigest()
        cached = translation.cached_for(db, sha)
        if not cached and not aps.configured:
            raise APIError(400, "APS_NOT_CONFIGURED",
                           "Chưa cấu hình key Autodesk. Thêm vào backend/.env hoặc dùng nhà mẫu.")
        path = folder / f"{sha}.{ext}"  # tên theo hash nên không lo path traversal
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    pid = create(db, (name or filename)[:120], ext, "uploading", sha256=sha, file_path=str(path))
    if cached:
        translation.apply_cache(db, pid, cached)
    else:
        tasks.add_task(translation.process, db, aps, pid)
    return detail(db, pid)


@router.get("/{pid}")
def get_project(request: Request, pid: str):
    return detail(request.app.state.db, pid)


@router.get("/{pid}/status")
def status(request: Request, pid: str):
    p = request.app.state.db.project(pid)
    return {k: p[k] for k in ("status", "progress_pct", "step_label", "error_message")}


@router.post("/{pid}/retry")
def retry(request: Request, pid: str, tasks: BackgroundTasks):
    db, aps = request.app.state.db, request.app.state.aps
    p = db.project(pid)
    claimed = db.run("UPDATE projects SET status='uploading', error_message=NULL WHERE id=? AND status='error'", pid)
    if not claimed:
        raise APIError(409, "NOT_IN_ERROR", "Chỉ thử lại được dự án đang lỗi.")
    tasks.add_task(translation.process, db, aps, p["id"])
    return detail(db, pid)


@router.put("/{pid}/dwg-inputs")
def dwg_inputs(request: Request, pid: str, body: DwgInputs):
    db = request.app.state.db
    p = db.project(pid)
    if p["source_type"] != "dwg" or p["status"] not in ("needs_dwg_inputs", "ready"):
        raise APIError(409, "NOT_DWG_READY", "Dự án này chưa thể nhập thông số .dwg.")
    db.update("projects", pid, dwg_inputs=body.model_dump(), status="ready")
    return detail(db, pid)


@router.put("/{pid}/baseline-specs")
def baseline_specs(request: Request, pid: str, body: BaselineSpecs):
    db = request.app.state.db
    p = db.project(pid)
    if p["source_type"] == "dwg":
        raise APIError(409, "USE_DWG_INPUTS", "File .dwg chỉnh qua bảng thông số (dwg-inputs).")
    specs = {**(p["baseline_specs"] or {}), **body.model_dump(exclude_none=True)}
    db.update("projects", pid, baseline_specs=specs)
    return detail(db, pid)


@router.delete("/{pid}", status_code=204)
def delete(request: Request, pid: str):
    db = request.app.state.db
    db.project(pid)
    db.run("DELETE FROM projects WHERE id=?", pid)  # giữ translation_cache và object OSS
