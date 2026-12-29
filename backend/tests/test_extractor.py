from app.extractor import extract

def test_extract_maps_categories_and_units():
    tree = [{"objectid": 1, "name": "Model", "objects": [
        {"objectid": 2, "name": "Walls", "objects": [{"objectid": 3, "name": "Basic Wall [1]"}]},
        {"objectid": 4, "name": "Structural Foundations", "objects": [{"objectid": 5, "name": "Footing [2]"}]}]}]
    props = [{"objectid": 3, "properties": {"Dimensions": {"Area": "18.500 m^2"}, "Constraints": {"Base Constraint": "Level 1"}}},
             {"objectid": 5, "properties": {"Dimensions": {"Volume": "100 ft^3"}}}]
    r = extract(tree, props)
    assert r["elements"]["3"]["stage_id"] == "tho" and r["elements"]["5"]["stage_id"] == "mong"
    assert r["quantities"]["wall_area_m2"] == 18.5
    assert round(r["quantities"]["foundation_m3"], 2) == 2.83
    assert r["confidence"] == "medium"
