"""Dự toán tham khảo nhà ở dân dụng VN. Đơn giá/định mức là số ước lượng, cần thay bằng báo giá thật."""
import copy
import math
from datetime import datetime, timezone

STAGES = [  # id, tên, mô tả, đơn giá nhân công+máy /m², số tuần gốc, số thợ gốc
    ("mong", "Móng & nền", "Đào móng, đổ bê tông móng và nền", 1_600_000, 3, 6),
    ("tho", "Phần thô", "Khung bê tông cốt thép, mái và xây tường", 1_300_000, 7, 8),
    ("hoanthien", "Hoàn thiện", "Trát, lát gạch, sơn và lắp cửa", 1_500_000, 10, 8),
    ("mep", "Điện nước", "Dây điện, ống nước và thiết bị vệ sinh", 500_000, 5, 4),
]
MATERIALS = {  # key: (tên, đơn vị, đơn giá, hao hụt %, số lẻ)
    "xi_mang": ("Xi măng", "bao (50kg)", 90_000, 5, 0),
    "thep": ("Thép xây dựng", "tấn", 15_500_000, 5, 1),
    "cat": ("Cát", "m³", 450_000, 7, 1),
    "da": ("Đá 1x2", "m³", 400_000, 5, 1),
    "coc_betong": ("Cọc bê tông", "m", 230_000, 2, 0),
    "gach_dac": ("Gạch đặc", "viên", 1_300, 7, 0),
    "gach_nhe": ("Gạch nhẹ", "viên", 10_000, 5, 0),
    "chong_tham": ("Chống thấm mái", "m²", 120_000, 5, 0),
    "ton": ("Tôn lợp mái", "m²", 180_000, 5, 0),
    "ngoi": ("Ngói lợp", "viên", 16_000, 5, 0),
    "gach_lat": ("Gạch lát / ốp", "m²", 220_000, 7, 0),
    "son": ("Sơn", "thùng (18L)", 1_800_000, 5, 1),
    "cua": ("Cửa đi & cửa sổ", "bộ", 4_500_000, 0, 0),
    "day_dien": ("Dây điện", "cuộn", 700_000, 5, 0),
    "ong_nuoc": ("Ống nước", "m", 45_000, 5, 0),
    "wc": ("Thiết bị WC", "bộ", 6_000_000, 0, 0),
}
FINISH_KEYS = {"gach_lat", "son", "cua", "day_dien", "ong_nuoc", "wc"}
TIER_PRICE = {"basic": 0.8, "standard": 1.0, "premium": 1.4}
TIER_LABOR = {"basic": 0.9, "standard": 1.0, "premium": 1.2}
FOUNDATION = {"don": 0.8, "bang": 1.0, "coc": 1.15}
HOUSE_LABOR = {"cap4": 0.9, "nha_pho": 1.0, "biet_thu": 1.25}
DEFAULT_SPECS = {"house_type": "nha_pho", "tier": "standard", "foundation_type": "bang", "roof_type": "betong",
                 "wall_material": "gach_dac", "facade_count": 1, "area_m2": 150, "floors": 2, "floor_height_m": 3.6}


def _quantities(spec, base, measured):
    """Khối lượng tự tính (chưa gồm hao hụt) theo giai đoạn."""
    delta, mult = spec.get("floors_delta", 0), spec.get("area_multiplier", 1.0)
    floors = max(1, base["floors"] + delta)
    ground = base["area_m2"] / base["floors"] * mult
    total = ground * floors
    body = total / base["area_m2"]
    found = mult * max(0.5, 1 + 0.15 * delta)
    ff = FOUNDATION[spec["foundation_type"]]
    facade = 1 + 0.04 * (spec["facade_count"] - 1)
    height = spec.get("floor_height_m", 3.6) / 3.6
    # số đo từ mô hình ứng với diện tích lúc trích xuất; co giãn nếu người dùng đổi diện tích
    ref = measured.get("floor_area_m2") or base["area_m2"]
    scale = total / ref

    def m(key, fallback, factor=scale):
        return measured[key] * factor if measured.get(key) else fallback

    fm3 = m("foundation_m3", 0, found * base["area_m2"] / ref)
    if fm3:
        mong = {"xi_mang": fm3 * 7, "thep": fm3 * 0.08, "cat": fm3 * 0.5, "da": fm3 * 0.85}
    else:
        a = base["area_m2"] / base["floors"] * found * ff
        mong = {"xi_mang": a * 1.6, "thep": a * 0.018, "cat": a * 0.25, "da": a * 0.3, "gach_dac": a * 40}
    if spec["foundation_type"] == "coc":
        mong["coc_betong"] = ground * 1.5

    cm3 = m("concrete_m3", 0)
    tho = ({"xi_mang": cm3 * 7, "thep": cm3 * 0.1, "cat": cm3 * 0.5, "da": cm3 * 0.85} if cm3 else
           {"xi_mang": total * 2.2, "thep": total * 0.032, "cat": total * 0.35, "da": total * 0.25})
    wall = m("wall_area_m2", total * 1.7 * height * facade)
    brick = spec["wall_material"]
    tho[brick] = wall * (65 if brick == "gach_dac" else 8.5)
    roof = m("roof_area_m2", ground * 1.1, mult)
    if spec["roof_type"] == "betong":
        tho["chong_tham"] = roof
        tho["xi_mang"] += roof * 0.6
    elif spec["roof_type"] == "ton":
        tho["ton"] = roof * 1.15
    else:
        tho["ngoi"] = roof * 1.25 * 22

    openings = measured.get("doors", 0) + measured.get("windows", 0)
    finishing = {"xi_mang": total * 1.2, "cat": total * 0.15, "gach_lat": total * 1.25,
                 "son": total * 0.05 * facade * height,
                 "cua": openings * scale if openings else total / 12 * facade}
    mep = {"day_dien": total * 0.1, "ong_nuoc": total * 1.2, "wc": max(floors, round(total / 50))}
    return {"mong": mong, "tho": tho, "hoanthien": finishing, "mep": mep}, total, body, found * ff


def _half(x):
    return max(0.5, round(x * 2) / 2)


def _compute(base, overrides, assumptions, measured):
    spec = {**base, **{k: v for k, v in assumptions.items() if v is not None}}
    qty, total, body, found = _quantities(spec, base, measured)
    mats = overrides.get("materials", {})
    stage_ov = overrides.get("stages", {})
    prices = assumptions.get("unit_price_overrides") or {}
    wastes = assumptions.get("wastage_overrides") or {}
    scen_stages = {s["stage_id"]: s for s in assumptions.get("stage_overrides") or []}
    stages = []
    for sid, name, desc, rate, weeks, workers in STAGES:
        items = []
        for key, q in qty[sid].items():
            label, unit, price, waste, digits = MATERIALS[key]
            if key in FINISH_KEYS:
                price = round(price * TIER_PRICE[spec["tier"]])
            ov = mats.get(key, {})
            o_price = prices.get(key, ov.get("unit_price"))
            o_waste = wastes.get(key, ov.get("wastage_pct"))
            eff_price = price if o_price is None else o_price
            eff_waste = waste if o_waste is None else o_waste
            auto_qty = round(q, digits)
            eff_qty = round(auto_qty * (1 + eff_waste / 100), digits)
            overridden = o_price is not None or o_waste is not None
            items.append({
                "key": key, "name": label, "unit": unit, "auto_qty": auto_qty, "wastage_pct": eff_waste,
                "auto_wastage_pct": waste, "effective_qty": eff_qty, "auto_unit_price": price,
                "override_unit_price": o_price, "effective_unit_price": eff_price,
                "effective_total": round(eff_qty * eff_price),
                "auto_total": round(round(auto_qty * (1 + waste / 100), digits) * price),
                "is_overridden": overridden, "updated_by_label": ov.get("by") if overridden else None,
                "updated_at": ov.get("at") if overridden else None,
            })
        factor = found if sid == "mong" else body
        base_area = base["area_m2"] / base["floors"] if sid == "mong" else base["area_m2"]
        auto_labor = round(rate * base_area * factor * HOUSE_LABOR[spec["house_type"]]
                           * (TIER_LABOR[spec["tier"]] if sid == "hoanthien" else 1))
        size = math.sqrt(total / 150)
        auto_w = max(2, round(workers * size))
        auto_d = _half(weeks * size)
        ov, sc = stage_ov.get(sid, {}), scen_stages.get(sid, {})
        w, d, labor = ov.get("workers"), ov.get("duration_weeks"), ov.get("labor_cost")
        if assumptions.get("crew_size"):
            w, d = max(1, round(assumptions["crew_size"] * workers / 8)), None
        if sc:
            if sc.get("workers") is not None or sc.get("duration_weeks") is not None:
                w, d = sc.get("workers"), sc.get("duration_weeks")
            labor = sc.get("labor_cost") if sc.get("labor_cost") is not None else labor
        # cùng khối lượng công việc: đổi thợ thì đổi số tuần và ngược lại, tiền công giữ nguyên
        eff_d = d if d is not None else (_half(auto_d * auto_w / w) if w else auto_d)
        eff_w = w if w is not None else (max(1, math.ceil(auto_d * auto_w / d)) if d else auto_w)
        eff_labor = auto_labor if labor is None else labor
        materials = sum(i["effective_total"] for i in items)
        stages.append({
            "id": sid, "name": name, "description": desc, "materials_cost": materials,
            "auto_labor_cost": auto_labor, "effective_labor_cost": eff_labor,
            "auto_cost": sum(i["auto_total"] for i in items) + auto_labor,
            "effective_cost": materials + eff_labor,
            "is_overridden": any(i["is_overridden"] for i in items) or any(x is not None for x in (w, d, labor)),
            "auto_duration_weeks": auto_d, "effective_duration_weeks": eff_d,
            "auto_workers": auto_w, "effective_workers": eff_w, "items": items,
        })

    mong, tho, fin, mep = stages
    mong["start_week"] = 1
    tho["start_week"] = 1 + mong["effective_duration_weeks"]
    fin["start_week"] = tho["start_week"] + tho["effective_duration_weeks"]
    mep["start_week"] = max(tho["start_week"], fin["start_week"] - 2)  # chạy song song cuối phần thô
    weeks = max(s["start_week"] + s["effective_duration_weeks"] for s in stages) - 1
    cost = sum(s["effective_cost"] for s in stages)
    for s in stages:
        s["cost_pct"] = round(s["effective_cost"] * 100 / cost) if cost else 0
    crew = sum(s["effective_workers"] * s["effective_duration_weeks"] for s in stages) / weeks
    return {"tier": spec["tier"], "area_m2": round(total, 1), "stages": stages,
            "kpis": {"total_cost": cost, "cost_per_m2": round(cost / total), "total_weeks": weeks,
                     "avg_workers": round(crew)}}


def _by_key(result):
    out = {}
    for s in result["stages"]:
        for i in s["items"]:
            v = out.setdefault(i["key"], [0, 0])
            v[0] += i["effective_qty"]
            v[1] += i["effective_total"]
    return out


def estimate(specs, overrides=None, assumptions=None, measured=None):
    overrides, measured = overrides or {}, measured or {}
    result = _compute(specs, overrides, assumptions or {}, measured)
    ref = _compute(specs, overrides, {}, measured)
    k = result["kpis"]
    k["total_cost_delta"] = k["total_cost"] - ref["kpis"]["total_cost"]
    k["total_weeks_delta"] = k["total_weeks"] - ref["kpis"]["total_weeks"]
    for s, b in zip(result["stages"], ref["stages"]):
        s["cost_delta"] = s["effective_cost"] - b["effective_cost"]
        s["weeks_delta"] = s["effective_duration_weeks"] - b["effective_duration_weeks"]
    new, old = _by_key(result), _by_key(ref)
    highlights = []
    for key in set(new) | set(old):
        dq = new.get(key, [0, 0])[0] - old.get(key, [0, 0])[0]
        dc = new.get(key, [0, 0])[1] - old.get(key, [0, 0])[1]
        if dc:
            name, unit = MATERIALS[key][:2]
            money = f"{abs(dc) / 1e6:.1f}".replace(".", ",")
            highlights.append({"key": key, "name": name, "unit": unit, "qty_delta": round(dq, 1), "cost_delta": dc,
                               "summary": f"{name}: chi phí {'tăng' if dc > 0 else 'giảm'} ~{money} triệu"})
    result["material_highlights"] = sorted(highlights, key=lambda h: -abs(h["cost_delta"]))[:5]
    result["notes"] = ["Đơn giá và định mức là số tham khảo, đã gồm hao hụt vật tư theo từng loại.",
                       "Không thay thế dự toán của kỹ sư hoặc báo giá của nhà thầu."]
    return result


def apply_overrides(current, material_overrides, stage_overrides, reset_keys, by):
    out = copy.deepcopy(current or {})
    out.setdefault("materials", {})
    out.setdefault("stages", {})
    fields = {"material": ("materials", "unit_price"), "material_wastage": ("materials", "wastage_pct"),
              "stage_duration": ("stages", "duration_weeks"), "stage_workers": ("stages", "workers"),
              "stage_labor": ("stages", "labor_cost")}
    for key in reset_keys:
        if key == "all":
            out = {"materials": {}, "stages": {}}
            continue
        kind, _, target = key.partition(":")
        if kind not in fields:
            raise ValueError(f"reset_keys không hợp lệ: {key}")
        group, field = fields[kind]
        out[group].get(target, {}).pop(field, None)
    at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for group, id_field, entries, names in (
            ("materials", "key", material_overrides, ("unit_price", "wastage_pct")),
            ("stages", "stage_id", stage_overrides, ("duration_weeks", "workers", "labor_cost"))):
        for entry in entries:
            values = {n: entry[n] for n in names if entry.get(n) is not None}
            if values:
                out[group].setdefault(entry[id_field], {}).update(values, by=by, at=at)
    return out
