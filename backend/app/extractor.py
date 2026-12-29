"""Bóc tách khối lượng từ metadata Model Derivative của file .rvt."""
import re

CATEGORY_STAGE = {
    "structural foundations": "mong",
    "walls": "tho", "floors": "tho", "structural columns": "tho", "columns": "tho",
    "structural framing": "tho", "roofs": "tho", "stairs": "tho",
    "doors": "hoanthien", "windows": "hoanthien", "ceilings": "hoanthien", "railings": "hoanthien",
    "curtain panels": "hoanthien", "curtain wall mullions": "hoanthien",
    "pipes": "mep", "pipe fittings": "mep", "plumbing fixtures": "mep", "conduits": "mep",
    "electrical fixtures": "mep", "electrical equipment": "mep", "lighting fixtures": "mep", "ducts": "mep",
}
LABELS = {"walls": "Tường", "floors": "Sàn", "roofs": "Mái", "doors": "Cửa đi", "windows": "Cửa sổ",
          "columns": "Cột", "structural columns": "Cột", "structural framing": "Dầm",
          "structural foundations": "Móng", "stairs": "Cầu thang", "ceilings": "Trần"}
UNITS = {"m^2": 1, "m²": 1, "ft^2": 0.092903, "ft²": 0.092903, "mm^2": 1e-6,
         "m^3": 1, "m³": 1, "ft^3": 0.0283168, "ft³": 0.0283168, "cf": 0.0283168, "sf": 0.092903}


def _number(value):
    match = re.match(r"\s*([\d.,]+)\s*(\S*)", str(value or ""))
    if not match:
        return 0.0
    try:
        return float(match[1].replace(",", "")) * UNITS.get(match[2], 1)
    except ValueError:
        return 0.0


def _find(props, name):
    for group in props.values():
        if isinstance(group, dict) and name in group:
            return group[name]
    return None


def _leaves(nodes, category=None):
    for node in nodes:
        name = str(node.get("name", "")).lower()
        cat = category or (name if name in CATEGORY_STAGE else None)
        if node.get("objects"):
            yield from _leaves(node["objects"], cat)
        elif category:
            yield node["objectid"], category


def extract(tree, props):
    by_id = {p["objectid"]: p.get("properties", {}) for p in props}
    totals = dict.fromkeys(("foundation_m3", "concrete_m3", "wall_area_m2", "roof_area_m2",
                            "floor_area_m2", "doors", "windows"), 0)
    elements, levels = {}, set()
    for oid, cat in _leaves(tree):
        data = by_id.get(oid, {})
        area, volume = _number(_find(data, "Area")), _number(_find(data, "Volume"))
        level = _find(data, "Base Constraint") or _find(data, "Level")
        if cat == "structural foundations":
            totals["foundation_m3"] += volume
        elif cat in ("floors", "columns", "structural columns", "structural framing"):
            totals["concrete_m3"] += volume
        if cat == "walls":
            totals["wall_area_m2"] += area
            if level:
                levels.add(level)
        elif cat == "floors":
            totals["floor_area_m2"] += area
        elif cat == "roofs":
            totals["roof_area_m2"] += area
        elif cat in ("doors", "windows"):
            totals[cat] += 1
        label = LABELS.get(cat, cat.title()) + (f" · {level}" if level else "")
        metric = f"{area:.1f} m²" if area else f"{volume:.2f} m³" if volume else ""
        elements[str(oid)] = {"stage_id": CATEGORY_STAGE[cat], "label": label, "metric": metric.replace(".", ",")}
    quantities = {k: round(v, 2) for k, v in totals.items() if v}
    core = ("wall_area_m2", "floor_area_m2", "concrete_m3")
    found = sum(k in quantities for k in core)
    confidence = "high" if found == 3 else "medium" if elements else "low"
    return {"quantities": quantities, "elements": elements, "floors": len(levels) or None,
            "confidence": confidence, "element_count": len(elements)}
