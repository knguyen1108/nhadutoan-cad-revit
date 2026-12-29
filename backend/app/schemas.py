from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

Stage = Literal["mong", "tho", "hoanthien", "mep"]
House = Literal["cap4", "nha_pho", "biet_thu"]
Tier = Literal["basic", "standard", "premium"]
Foundation = Literal["don", "bang", "coc"]
Roof = Literal["ton", "betong", "ngoi"]
Wall = Literal["gach_dac", "gach_nhe"]
Key = Literal["xi_mang", "thep", "cat", "da", "coc_betong", "gach_dac", "gach_nhe", "chong_tham", "ton",
              "ngoi", "gach_lat", "son", "cua", "day_dien", "ong_nuoc", "wc"]


class Strict(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)


class MaterialOverride(Strict):
    key: Key
    unit_price: Optional[int] = Field(None, ge=0, le=10**11)
    wastage_pct: Optional[float] = Field(None, ge=0, le=100)


class StageOverride(Strict):
    stage_id: Stage
    duration_weeks: Optional[float] = Field(None, gt=0, le=520)
    workers: Optional[int] = Field(None, ge=1, le=500)
    labor_cost: Optional[int] = Field(None, ge=0, le=10**12)


class Overrides(Strict):
    updated_by_label: Optional[str] = Field(None, max_length=60)
    material_overrides: list[MaterialOverride] = []
    stage_overrides: list[StageOverride] = []
    reset_keys: list[str] = []


class Assumptions(Strict):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)
    house_type: Optional[House] = None
    tier: Optional[Tier] = None
    foundation_type: Optional[Foundation] = None
    roof_type: Optional[Roof] = None
    wall_material: Optional[Wall] = None
    facade_count: Optional[Literal[1, 2, 3]] = None
    floors_delta: int = Field(0, ge=-10, le=10)
    area_multiplier: float = Field(1.0, gt=0, le=10)
    crew_size: Optional[int] = Field(None, ge=1, le=500)
    unit_price_overrides: dict[Key, int] = {}
    wastage_overrides: dict[Key, float] = {}
    stage_overrides: list[StageOverride] = []


class ScenarioIn(Strict):
    name: str = Field(min_length=1, max_length=80)
    assumptions: Assumptions = Assumptions()


class ScenarioPatch(Strict):
    name: Optional[str] = Field(None, min_length=1, max_length=80)
    assumptions: Optional[Assumptions] = None


class DwgInputs(Strict):
    house_type: House
    area_per_floor_m2: float = Field(gt=0, le=5000)
    floors: int = Field(ge=1, le=10)
    floor_height_m: float = Field(3.6, ge=2, le=8)
    foundation_type: Foundation
    tier: Tier
    roof_type: Roof = "betong"
    wall_material: Wall = "gach_dac"
    facade_count: Literal[1, 2, 3] = 1


class BaselineSpecs(Strict):
    tier: Optional[Tier] = None
    foundation_type: Optional[Foundation] = None
    roof_type: Optional[Roof] = None
    wall_material: Optional[Wall] = None
    house_type: Optional[House] = None
    facade_count: Optional[Literal[1, 2, 3]] = None
    area_m2: Optional[float] = Field(None, gt=0, le=50000)
    floors: Optional[int] = Field(None, ge=1, le=10)


class Anchor(Strict):
    anchor_type: Literal["world3d", "sheet2d", "svg_pct"]
    position: dict[str, float]
    db_id: Optional[int] = None
    viewable_guid: Optional[str] = None
    camera_state: Optional[dict] = None


class CommentIn(Strict):
    author_label: str = Field(min_length=1, max_length=60)
    body: str = Field(min_length=1, max_length=2000)
    stage_id: Optional[Stage] = None
    anchor: Anchor


class CommentPatch(Strict):
    body: Optional[str] = Field(None, min_length=1, max_length=2000)
    status: Optional[Literal["open", "resolved"]] = None
