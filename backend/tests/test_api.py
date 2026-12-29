import pytest
from fastapi.testclient import TestClient

class FakeAPS:
    configured = True
    def __init__(self):
        self.jobs, self.fail_metadata = 0, False
    def upload(self, path, key): return "URN_" + key[:8]
    def manifest(self, urn): return {"status": "success"} if self.jobs else None
    def start_job(self, urn): self.jobs += 1
    def fetch_metadata(self, urn, ext):
        if self.fail_metadata: raise RuntimeError("metadata lỗi")
        return {"viewables": [{"guid": "g1", "name": "{3D}", "role": "3d"}], "default_guid": "g1",
                "tree": [], "props": []}

@pytest.fixture
def ctx(tmp_path, monkeypatch):
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    monkeypatch.setenv("APS_CLIENT_ID", "")
    monkeypatch.setenv("APS_CLIENT_SECRET", "")
    from app.main import create_app
    app = create_app()
    return TestClient(app), app

def up(c, name="a.rvt", data=b"abc"):
    return c.post("/api/projects/upload", files={"file": (name, data)})

def test_sample_works_without_keys(ctx):
    c, _ = ctx
    assert c.get("/api/health").json() == {"ok": True, "aps_configured": False}
    pid = c.post("/api/projects/sample").json()["id"]
    assert c.get(f"/api/projects/{pid}/estimate").json()["kpis"]["total_cost"] > 0
    assert c.get(f"/api/projects/{pid}/elements").json()["elements"]
    assert c.get("/api/projects").json()[0]["total_weeks"] > 0
    assert c.get("/api/aps/token").json()["error"]["code"] == "APS_NOT_CONFIGURED"

def test_overrides_scenarios_comments_export(ctx):
    c, _ = ctx
    u = f"/api/projects/{c.post('/api/projects/sample').json()['id']}"
    r = c.put(u + "/overrides", json={"updated_by_label": "KTS", "material_overrides": [{"key": "thep", "unit_price": 16200000}]})
    assert r.status_code == 200
    base = r.json()["kpis"]["total_cost"]
    s = c.post(u + "/scenarios", json={"name": "Khá", "assumptions": {"tier": "premium"}}).json()
    assert s["kpis"]["total_cost_delta"] > 0
    assert c.patch(f"{u}/scenarios/{s['scenario_id']}", json={"name": "Mới"}).json()["scenario_name"] == "Mới"
    assert c.get(u + "/estimate").json()["kpis"]["total_cost"] == base
    assert c.get(u + "/scenarios").json()[0]["is_baseline"]
    assert c.delete(u + "/scenarios/sc_baseline").status_code == 400
    cm = c.post(u + "/comments", json={"author_label": "Chủ nhà", "body": "Mở rộng cửa", "stage_id": "hoanthien",
                "anchor": {"anchor_type": "svg_pct", "position": {"x": 10, "y": 20}}}).json()
    c.patch(f"{u}/comments/{cm['id']}", json={"status": "resolved"})
    assert len(c.get(u + "/comments?status=resolved").json()) == 1
    csv = c.get(u + "/export?format=csv")
    assert csv.content.startswith(b"\xef\xbb\xbf") and "Thép" in csv.text
    bad = c.put(u + "/overrides", json={"material_overrides": [{"key": "thep", "unit_price": -1}]})
    assert bad.status_code == 422 and bad.json()["error"]["message"]

def test_cache_dedupe_survives_delete(ctx):
    c, app = ctx
    aps = app.state.aps = FakeAPS()
    a = up(c).json()["id"]
    assert c.get(f"/api/projects/{a}").json()["status"] == "ready"
    c.delete(f"/api/projects/{a}")
    b = up(c, "b.rvt").json()
    assert b["status"] == "ready" and b["id"] != a and aps.jobs == 1
    assert c.get("/api/aps/quota").json()["complex_used"] == 1
    d = up(c, "c.dwg", b"dwg").json()["id"]
    assert c.get(f"/api/projects/{d}").json()["status"] == "needs_dwg_inputs"
    r = c.put(f"/api/projects/{d}/dwg-inputs", json={"house_type": "cap4", "area_per_floor_m2": 80, "floors": 1,
              "foundation_type": "don", "tier": "basic"})
    assert r.json()["status"] == "ready"
    assert up(c, "e.dwg", b"dwg").json()["status"] == "needs_dwg_inputs"

def test_retry_does_not_resubmit_successful_job(ctx):
    c, app = ctx
    aps = app.state.aps = FakeAPS()
    aps.fail_metadata = True
    p = up(c).json()["id"]
    assert c.get(f"/api/projects/{p}/status").json()["status"] == "error"
    aps.fail_metadata = False
    c.post(f"/api/projects/{p}/retry")
    assert c.get(f"/api/projects/{p}/status").json()["status"] == "ready" and aps.jobs == 1

def test_reject_bad_extension(ctx):
    c, _ = ctx
    assert up(c, "x.exe").status_code == 400

def test_rvt_baseline_uses_measured_area_on_first_upload(ctx):
    c, app = ctx
    aps = app.state.aps = FakeAPS()
    meta = aps.fetch_metadata
    aps.fetch_metadata = lambda urn, ext: {**meta(urn, ext),
        "tree": [{"objectid": 1, "name": "Floors", "objects": [{"objectid": 2, "name": "Floor [1]"}]}],
        "props": [{"objectid": 2, "properties": {"Dimensions": {"Area": "200 m^2"}}}]}
    p = up(c).json()["id"]
    assert c.get(f"/api/projects/{p}").json()["baseline_specs"]["area_m2"] == 200
