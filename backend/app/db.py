import json
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone

from .errors import not_found

SCHEMA = """
CREATE TABLE IF NOT EXISTS projects(
  id TEXT PRIMARY KEY, name TEXT, source_type TEXT, status TEXT, sha256 TEXT, urn TEXT, file_path TEXT,
  created_at TEXT, error_message TEXT, progress_pct INTEGER DEFAULT 0, step_label TEXT,
  default_viewable_guid TEXT, viewables TEXT, extraction TEXT, elements TEXT,
  baseline_specs TEXT, dwg_inputs TEXT, overrides TEXT);
CREATE TABLE IF NOT EXISTS translation_cache(
  sha256 TEXT PRIMARY KEY, ext TEXT, urn TEXT, viewables TEXT, default_viewable_guid TEXT,
  extraction TEXT, elements TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS scenarios(
  id TEXT PRIMARY KEY, project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT, assumptions TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS comments(
  id TEXT PRIMARY KEY, project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  author_label TEXT, body TEXT, status TEXT, stage_id TEXT, anchor TEXT, created_at TEXT);
CREATE TABLE IF NOT EXISTS quota(month TEXT, kind TEXT, used INTEGER, PRIMARY KEY(month, kind));
"""
JSON_COLS = {"viewables", "extraction", "elements", "baseline_specs", "dwg_inputs", "overrides",
             "assumptions", "anchor"}


def now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def new_id(prefix):
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


class DB:
    def __init__(self, path):
        self.path = path
        with self.conn() as c:
            c.executescript(SCHEMA)

    @contextmanager
    def conn(self):
        c = sqlite3.connect(self.path, timeout=15)
        c.row_factory = sqlite3.Row
        c.execute("PRAGMA foreign_keys=ON")
        try:
            with c:
                yield c
        finally:
            c.close()

    def all(self, sql, *args):
        with self.conn() as c:
            rows = c.execute(sql, args).fetchall()
        return [{k: json.loads(r[k]) if k in JSON_COLS and r[k] else r[k] for k in r.keys()} for r in rows]

    def one(self, sql, *args):
        rows = self.all(sql, *args)
        return rows[0] if rows else None

    def run(self, sql, *args):
        with self.conn() as c:
            return c.execute(sql, args).rowcount

    @staticmethod
    def _encode(values):
        return [json.dumps(v, ensure_ascii=False) if k in JSON_COLS and v is not None else v
                for k, v in values.items()]

    def insert(self, table, **values):
        cols = ",".join(values)
        marks = ",".join("?" * len(values))
        self.run(f"INSERT OR REPLACE INTO {table}({cols}) VALUES({marks})", *self._encode(values))

    def update(self, table, row_id, **values):
        sets = ",".join(f"{k}=?" for k in values)
        self.run(f"UPDATE {table} SET {sets} WHERE id=?", *self._encode(values), row_id)

    def project(self, pid):
        p = self.one("SELECT * FROM projects WHERE id=?", pid)
        if not p:
            raise not_found()
        return p
