from datetime import datetime, timezone

from fastapi import APIRouter, Request

router = APIRouter()


@router.get("/health")
def health(request: Request):
    return {"ok": True, "aps_configured": request.app.state.aps.configured}


@router.get("/aps/quota")
def quota(request: Request):
    month = datetime.now(timezone.utc).strftime("%Y-%m")
    used = {r["kind"]: r["used"] for r in request.app.state.db.all("SELECT * FROM quota WHERE month=?", month)}
    return {"month": month, "complex_used": used.get("complex", 0), "complex_limit": 20,
            "simple_used": used.get("simple", 0), "simple_limit": 60}


@router.get("/aps/token")
def token(request: Request):
    return request.app.state.aps.token("viewables:read")  # chỉ quyền đọc cho Viewer
