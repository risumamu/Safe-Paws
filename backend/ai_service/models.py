from typing import List, Optional
from pydantic import BaseModel, Field


class PredictionItem(BaseModel):
    label: str = Field(..., description="Predicted category or label")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score between 0.0 and 1.0")
    notes: Optional[str] = Field(None, description="Optional triage remarks or qualifying details")


class ImageQualityReport(BaseModel):
    is_acceptable: bool = Field(..., description="Whether image clarity suffices for visual triage")
    sharpness_score: float = Field(..., ge=0.0, le=1.0, description="Relative edge sharpness estimate")
    brightness_score: float = Field(..., ge=0.0, le=1.0, description="Average normalized luminosity")
    lighting: str = Field(..., description="Lighting condition: dark, normal, or overexposed")
    warnings: List[str] = Field(default_factory=list, description="Quality cautions (e.g. low resolution, blurry)")


class AIAnalysisResponse(BaseModel):
    breed: PredictionItem
    age_group: PredictionItem
    coat_colour: PredictionItem
    visible_injury: PredictionItem
    model_version: str = Field(..., description="Identifier of the vision pipeline")
    needs_review: bool = Field(..., description="Flag indicating human triage confirmation is recommended")
    analyzed_at: str = Field(..., description="ISO 8601 UTC timestamp of analysis")
    image_quality: ImageQualityReport
    disclaimer: str = Field(..., description="Mandatory animal welfare and legal disclaimer")


class HealthStatusResponse(BaseModel):
    status: str
    service: str
    version: str
    pipeline_ready: bool
