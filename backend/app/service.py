from . import estimator
from .errors import APIError, not_found

BASELINE_ID = "sc_baseline"


def specs_for(p):
    specs = {**estimator.DEFAULT_SPECS, **(p["baseline_specs"] or {})}
    if p["source_type"] == "dwg":
        d = p["dwg_inputs"]
        specs.update(d, area_m2=d["area_per_floor_m2"] * d["floors"])
    return specs


def scenario_row(db, pid, sid):
    row = db.one("SELECT * FROM scenarios WHERE id=? AND project_id=?", sid, pid)
    if not row:
        raise not_found("Phương án")
    return row


def build(db, p, sid=None):
    """Trả về đúng schema GET /estimate."""
    if p["status"] != "ready":
        raise APIError(409, "NOT_READY", "Dự án chưa sẵn sàng để dự toán.")
    scen = scenario_row(db, p["id"], sid) if sid and sid != BASELINE_ID else None
    measured = (p["extraction"] or {}).get("quantities", {})
    result = estimator.estimate(specs_for(p), p["overrides"], scen and scen["assumptions"], measured)
    source, confidence = {"sample": ("sample", "high"), "dwg": ("dwg_inputs", "medium")}.get(
        p["source_type"], (None, None))
    if not source:
        confidence = (p["extraction"] or {}).get("confidence", "low")
        source = "rvt_extracted" if measured else "rvt_fallback"
        if confidence != "high":
            result["notes"].append("Mô hình thiếu một số khối lượng, phần thiếu được ước tính theo diện tích.")
    return {"project_id": p["id"], "scenario_id": scen["id"] if scen else BASELINE_ID,
            "scenario_name": scen["name"] if scen else "Bản gốc", "is_baseline": not scen,
            "estimation_source": source, "confidence": confidence,
            "assumptions": scen["assumptions"] if scen else {}, **result}
