"""Nhà phố 2 tầng 5×15 m dùng khi không có key APS."""
NAME = "Nhà mẫu: Nhà phố 2 tầng 5×15m"
# id phần tử trong sơ đồ SVG của frontend
ELEMENTS = {
    str(i): {"stage_id": s, "label": label, "metric": metric} for i, s, label, metric in (
        (1, "mong", "Móng băng", "75 m²"), (2, "mong", "Nền tầng trệt", "75 m²"),
        (3, "tho", "Cột & dầm bê tông", ""), (4, "tho", "Tường gạch tầng 1", "128 m²"),
        (5, "tho", "Tường gạch tầng 2", "128 m²"), (6, "tho", "Sàn tầng 2", "75 m²"),
        (7, "tho", "Mái bê tông", "83 m²"), (8, "hoanthien", "Cửa đi & cửa sổ", "13 bộ"),
        (9, "hoanthien", "Gạch lát sàn", "150 m²"), (10, "mep", "Điện", ""), (11, "mep", "Cấp thoát nước", ""))
}
