from typing import Literal

from fastapi import APIRouter, Request

from ..db import new_id, now
from ..errors import not_found
from ..schemas import CommentIn, CommentPatch

router = APIRouter(prefix="/projects/{pid}/comments")


def one(db, pid, cid):
    row = db.one("SELECT * FROM comments WHERE id=? AND project_id=?", cid, pid)
    if not row:
        raise not_found("Ghi chú")
    return row


@router.get("")
def list_comments(request: Request, pid: str, status: Literal["all", "open", "resolved"] = "all"):
    db = request.app.state.db
    db.project(pid)
    rows = db.all("SELECT * FROM comments WHERE project_id=? ORDER BY rowid", pid)
    return [r for r in rows if status in ("all", r["status"])]


@router.post("", status_code=201)
def create(request: Request, pid: str, body: CommentIn):
    db = request.app.state.db
    db.project(pid)
    cid = new_id("c")
    db.insert("comments", id=cid, project_id=pid, status="open", created_at=now(), **body.model_dump())
    return one(db, pid, cid)


@router.patch("/{cid}")
def patch(request: Request, pid: str, cid: str, body: CommentPatch):
    db = request.app.state.db
    one(db, pid, cid)
    if changes := body.model_dump(exclude_none=True):
        db.update("comments", cid, **changes)
    return one(db, pid, cid)


@router.delete("/{cid}", status_code=204)
def delete(request: Request, pid: str, cid: str):
    db = request.app.state.db
    one(db, pid, cid)
    db.run("DELETE FROM comments WHERE id=?", cid)
