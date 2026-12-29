from fastapi import APIRouter, Request

from .. import service
from ..db import new_id, now
from ..errors import APIError
from ..schemas import ScenarioIn, ScenarioPatch

router = APIRouter(prefix="/projects/{pid}/scenarios")


@router.get("")
def list_scenarios(request: Request, pid: str):
    db = request.app.state.db
    p = db.project(pid)
    rows = db.all("SELECT * FROM scenarios WHERE project_id=? ORDER BY rowid", pid)
    out = []
    for sid in [None] + [r["id"] for r in rows]:
        r = service.build(db, p, sid)
        out.append({"id": r["scenario_id"], "name": r["scenario_name"], "is_baseline": r["is_baseline"],
                    "assumptions": r["assumptions"], "kpis": r["kpis"]})
    return out


@router.post("", status_code=201)
def create(request: Request, pid: str, body: ScenarioIn):
    db = request.app.state.db
    p = db.project(pid)
    service.build(db, p)
    sid = new_id("sc")
    db.insert("scenarios", id=sid, project_id=pid, name=body.name,
              assumptions=body.assumptions.model_dump(exclude_unset=True), created_at=now())
    return service.build(db, p, sid)


@router.patch("/{sid}")
def patch(request: Request, pid: str, sid: str, body: ScenarioPatch):
    db = request.app.state.db
    p = db.project(pid)
    if sid == service.BASELINE_ID:
        raise APIError(400, "BASELINE_LOCKED", "Bản gốc chỉnh qua overrides hoặc baseline-specs.")
    service.scenario_row(db, pid, sid)
    changes = {}
    if body.name is not None:
        changes["name"] = body.name
    if body.assumptions is not None:  # thay toàn bộ assumptions
        changes["assumptions"] = body.assumptions.model_dump(exclude_unset=True)
    if changes:
        db.update("scenarios", sid, **changes)
    return service.build(db, p, sid)


@router.delete("/{sid}", status_code=204)
def delete(request: Request, pid: str, sid: str):
    db = request.app.state.db
    db.project(pid)
    if sid == service.BASELINE_ID:
        raise APIError(400, "BASELINE_LOCKED", "Không thể xoá bản gốc.")
    service.scenario_row(db, pid, sid)
    db.run("DELETE FROM scenarios WHERE id=?", sid)
