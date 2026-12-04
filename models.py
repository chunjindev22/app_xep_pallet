"""Data models for pallet stacking simulation."""
from pydantic import BaseModel, Field, field_validator
from typing import Optional


class Pallet(BaseModel):
    """Pallet model with validation."""
    name: str = Field(..., min_length=1, max_length=100)
    length: float = Field(..., gt=0, le=5000, description="Length in mm")
    width: float = Field(..., gt=0, le=5000, description="Width in mm")
    height: float = Field(..., gt=0, le=5000, description="Height in mm")
    max_weight: float = Field(..., gt=0, le=10000, description="Max weight in kg")

    @field_validator('length', 'width', 'height', 'max_weight')
    @classmethod
    def validate_positive(cls, v: float) -> float:
        if v <= 0:
            raise ValueError('Value must be positive')
        return v


class Box(BaseModel):
    """Box model with validation."""
    length: float = Field(..., gt=0, le=5000, description="Length in mm")
    width: float = Field(..., gt=0, le=5000, description="Width in mm")
    height: float = Field(..., gt=0, le=5000, description="Height in mm")
    weight: float = Field(..., gt=0, le=1000, description="Weight in kg")

    @field_validator('length', 'width', 'height', 'weight')
    @classmethod
    def validate_positive(cls, v: float) -> float:
        if v <= 0:
            raise ValueError('Value must be positive')
        return v


class SimulationRequest(BaseModel):
    """Simulation request model."""
    pallet: Pallet
    box: Box
    strategy: str = Field(default="grid", pattern="^(grid|rotated|pinwheel-center|pinwheel-edge|cross|brick)$")
    target_quantity: Optional[int] = Field(default=None, gt=0, le=10000)
