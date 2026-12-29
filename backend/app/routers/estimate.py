import csv
import io

from fastapi import APIRouter, Request, Response

from .. import estimator, service
from ..errors import APIError
from ..schemas import Overrides

router = APIRouter(prefix="/projects/{pid}")


@router.get("/elements")
def elements(request: Request, pid: str):
    p = request.app.state.db.project(pid)
    return {"project_id": pid, "viewable_guid": p["default_viewable_guid"], "elements": p["elements"] or {}}


@router.get("/estimate")
def estimate(request: Request, pid: str, scenario_id: str | None = None):
    db = request.app.state.db
    return service.build(db, db.project(pid), scenario_id)


@router.put("/overrides")
def overrides(request: Request, pid: str, body: Overrides):
    db = request.app.state.db
    p = db.project(pid)
    service.build(db, p)  # chặn khi dự án chưa sẵn sàng
    data = body.model_dump()
    try:
        merged = estimator.apply_overrides(p["overrides"], data["material_overrides"], data["stage_overrides"],
                                           data["reset_keys"], data["updated_by_label"])
    except ValueError as exc:
        raise APIError(422, "INVALID_RESET_KEY", str(exc))
    db.update("projects", pid, overrides=merged)
    return service.build(db, db.project(pid))


def safe(value):
    """Chặn công thức Excel trong ô chữ."""
    return "'" + value if isinstance(value, str) and value[:1] in "=+-@" else value


@router.get("/export")
def export(request: Request, pid: str, scenario_id: str | None = None, format: str = "csv"):
    if format != "csv":
        raise APIError(400, "UNSUPPORTED_FORMAT", "Chỉ hỗ trợ xuất CSV.")
    db = request.app.state.db
    p = db.project(pid)
    r = service.build(db, p, scenario_id)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Dự án", safe(p["name"])])
    w.writerow(["Phương án", safe(r["scenario_name"])])
    w.writerow([])
    w.writerow(["Giai đoạn", "Khoản mục", "Số lượng (gồm hao hụt)", "Đơn vị", "Đơn giá (VNĐ)",
                "Thành tiền (VNĐ)", "Nguồn"])
    auto = "Ước tính từ thông số nhập" if p["source_type"] == "dwg" else "Tự tính"
    for s in r["stages"]:
        for i in s["items"]:
            w.writerow([s["name"], i["name"], i["effective_qty"], i["unit"], i["effective_unit_price"],
                        i["effective_total"], "Đã chỉnh tay" if i["is_overridden"] else auto])
        w.writerow([s["name"], "Nhân công & máy", "", "", "", s["effective_labor_cost"], ""])
    w.writerow(["", "TỔNG CỘNG", "", "", "", r["kpis"]["total_cost"], ""])
    return Response("\ufeff" + buf.getvalue(), media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": f'attachment; filename="du-toan-{pid}.csv"'})
