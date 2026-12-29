from app import estimator as E

SPECS = dict(E.DEFAULT_SPECS, area_m2=150, floors=2)

def est(overrides=None, assumptions=None):
    return E.estimate(SPECS, overrides=overrides, assumptions=assumptions)

def stage(r, sid):
    return next(s for s in r["stages"] if s["id"] == sid)

def item(r, sid, key):
    return next(i for i in stage(r, sid)["items"] if i["key"] == key)

def test_totals_add_up():
    r = est()
    for s in r["stages"]:
        assert s["materials_cost"] == sum(i["effective_total"] for i in s["items"])
        assert s["materials_cost"] + s["effective_labor_cost"] == s["effective_cost"]
    assert r["kpis"]["total_cost"] == sum(s["effective_cost"] for s in r["stages"])
    assert 900_000_000 < r["kpis"]["total_cost"] < 1_300_000_000

def test_wastage_applied():
    i = item(est(), "tho", "thep")
    assert i["effective_qty"] == round(i["auto_qty"] * 1.05, 1)
    assert i["effective_total"] == round(i["effective_qty"] * i["effective_unit_price"])

def test_price_override_is_project_wide():
    r = est({"materials": {"thep": {"unit_price": 20_000_000}}})
    for sid in ("mong", "tho"):
        i = item(r, sid, "thep")
        assert i["effective_unit_price"] == 20_000_000 and i["is_overridden"]
        assert i["auto_unit_price"] == 15_500_000

def test_apply_and_reset_overrides():
    o = E.apply_overrides({}, [{"key": "thep", "unit_price": 1, "wastage_pct": 9}],
                          [{"stage_id": "tho", "workers": 12}], [], "Nhà thầu")
    o = E.apply_overrides(o, [], [], ["material:thep"], None)
    assert "unit_price" not in o["materials"]["thep"]
    assert o["materials"]["thep"]["wastage_pct"] == 9
    assert E.apply_overrides(o, [], [], ["all"], None) == {"materials": {}, "stages": {}}

def test_speeding_up_keeps_labor_cost():
    a, b = est(), est({"stages": {"tho": {"workers": 16}}})
    assert stage(b, "tho")["effective_labor_cost"] == stage(a, "tho")["effective_labor_cost"]
    assert stage(b, "tho")["effective_duration_weeks"] < stage(a, "tho")["effective_duration_weeks"]

def test_schedule_overlap():
    r = est()
    tho, fin, mep = (stage(r, x) for x in ("tho", "hoanthien", "mep"))
    assert mep["start_week"] < fin["start_week"] == tho["start_week"] + tho["effective_duration_weeks"]
    assert r["kpis"]["total_weeks"] < sum(s["effective_duration_weeks"] for s in r["stages"])

def test_whatif_delta_and_inheritance():
    base = {"materials": {"thep": {"unit_price": 20_000_000}}}
    r = est(base, {"floors_delta": 1, "wall_material": "gach_nhe"})
    assert r["kpis"]["total_cost_delta"] == r["kpis"]["total_cost"] - est(base)["kpis"]["total_cost"] > 0
    assert sum(s["cost_delta"] for s in r["stages"]) == r["kpis"]["total_cost_delta"]
    assert item(r, "tho", "thep")["effective_unit_price"] == 20_000_000
    assert any(h["key"] == "gach_nhe" for h in r["material_highlights"])
    r2 = est(base, {"unit_price_overrides": {"thep": 10_000_000}})
    assert item(r2, "tho", "thep")["effective_unit_price"] == 10_000_000
    assert base["materials"]["thep"]["unit_price"] == 20_000_000
