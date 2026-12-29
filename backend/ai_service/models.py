from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class PredictionItem(BaseModel):
    label: str = Field(..., description="Predicted category or label")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score between 0.0 and 1.0")
    notes: Optional[str] = Field(None, description="Optional triage remarks or qualifying details")
    is_uncertain: bool = Field(False, description="Flag indicating confidence is below reliable threshold")


class BreedPredictionItemModel(BaseModel):
    breed: str = Field(..., description="Predicted canine breed name")
    confidence: float = Field(..., description="Confidence percentage or normalized score")


class ParentBreedPredictionModel(BaseModel):
    breed: str = Field(..., description="Possible parent breed name")
    confidence: Optional[float] = Field(None, description="Individual confidence percentage (0-100) if supported")


class AlternativeBreedCombinationModel(BaseModel):
    label: str = Field(..., description="Alternative breed combination description")
    parent_breeds: List[str] = Field(default_factory=list, description="Parent breeds in this alternative combination")
    confidence: Optional[float] = Field(None, description="Estimated confidence percentage (0-100) if supported")


class EarTagResultModel(BaseModel):
    status: str = Field("not_found", description="found, not_found, or unable_to_determine")
    id: Optional[str] = Field(None, description="Readable ear tag or QR code ID")
    notes: Optional[str] = Field(None, description="Ear tag triage observations")


class ImageQualityReport(BaseModel):
    is_acceptable: bool = Field(..., description="Whether image clarity suffices for visual triage")
    sharpness_score: float = Field(..., ge=0.0, le=1.0, description="Relative edge sharpness estimate")
    brightness_score: float = Field(..., ge=0.0, le=1.0, description="Average normalized luminosity")
    lighting: str = Field(..., description="Lighting condition: dark, normal, or overexposed")
    warnings: List[str] = Field(default_factory=list, description="Quality cautions (e.g. low resolution, blurry)")


class AIAnalysisResponse(BaseModel):
    dog_detected: bool = Field(True, description="Whether canine visual features were identified")
    breed: PredictionItem
    age_group: PredictionItem
    coat_colour: PredictionItem
    visible_injury: PredictionItem
    model_version: str = Field(..., description="Identifier of the vision pipeline")
    needs_review: bool = Field(..., description="Flag indicating human triage confirmation is recommended")
    uncertainty_warning: Optional[str] = Field(None, description="Warning if one or more predictions are uncertain")
    analyzed_at: str = Field(..., description="ISO 8601 UTC timestamp of analysis")
    image_quality: ImageQualityReport
    disclaimer: str = Field(..., description="Mandatory animal welfare and legal disclaimer")
    breed_type: str = Field("unknown", description="purebred, mixed_breed, or unknown")
    parent_breeds: List[ParentBreedPredictionModel] = Field(default_factory=list, description="Possible parent breeds for mixed-breed dogs")
    parent_breeds_unknown: bool = Field(False, description="True when dog appears mixed breed but parent breeds cannot be reliably determined")
    alternative_combinations: List[AlternativeBreedCombinationModel] = Field(default_factory=list, description="Alternative mixed-breed combinations when supported")
    breed_predictions: List[BreedPredictionItemModel] = Field(default_factory=list, description="Top 3 canine breed predictions from actual model output")
    selected_breed: Optional[str] = Field(None, description="Primary selected breed")
    ear_tag: Optional[EarTagResultModel] = Field(default_factory=lambda: EarTagResultModel(status="not_found"))
    gender: str = Field("unknown", description="Canine gender: male, female, or unknown")
    model_limitation: Optional[str] = Field(None, description="Honest limitation notice when local model lacks multi-breed/crossbreed labels")


class HealthStatusResponse(BaseModel):
    status: str
    service: str
    version: str
    pipeline_ready: bool
    models_configured: Dict[str, str] = Field(
        default_factory=lambda: {
            "dog_detector": "cv-contour-aspect-detector-v1",
            "breed_classifier": "mobilenet_v3-pariah-heuristic-v1",
            "age_classifier": "cv-proportion-age-estimator-v1",
            "coat_analyzer": "rgb-quantized-color-cluster-v1",
        }
    )


class ConfirmedAttributes(BaseModel):
    breed: str = Field(..., description="User-confirmed breed or breed type")
    breed_type: Optional[str] = Field(None, description="User-confirmed classification: purebred, mixed_breed, or unknown")
    parent_breeds: Optional[List[str]] = Field(None, description="User-confirmed parent breeds for mixed-breed dogs")
    age_group: str = Field(..., description="User-confirmed age group (Puppy, Adolescent, Adult, Senior, Uncertain)")
    coat_colour: str = Field(..., description="User-confirmed coat colour and markings")
    markings: Optional[str] = Field(None, description="Optional markings or distinctive traits")


class CorrectionFlags(BaseModel):
    breed_corrected: bool = Field(False, description="Whether user changed the breed prediction")
    age_group_corrected: bool = Field(False, description="Whether user changed the age group prediction")
    coat_colour_corrected: bool = Field(False, description="Whether user changed the coat colour prediction")


class Base64AnalysisRequest(BaseModel):
    image_base64: str = Field(..., description="Base64 encoded JPEG, PNG, or WebP photograph")
    description: Optional[str] = Field(None, description="Optional incident description notes")
    report_type: Optional[str] = Field(None, description="Optional incident category")



class ReportLocation(BaseModel):
    latitude: Optional[float] = Field(None, description="GPS Latitude")
    longitude: Optional[float] = Field(None, description="GPS Longitude")
    address: Optional[str] = Field(None, description="Resolved human-readable address")


class DogAnalysisReportCreate(BaseModel):
    user_id: str = Field(..., description="Reporting user UID")
    image_uri: Optional[str] = Field(None, description="Local or temporary image URI")
    image_url: Optional[str] = Field(None, description="Cloud storage image URL")
    original_predictions: Dict[str, Any] = Field(..., description="Original AI predictions with confidence values")
    confirmed_attributes: ConfirmedAttributes = Field(..., description="User confirmed or corrected attributes")
    corrections: CorrectionFlags = Field(..., description="Flags indicating which attributes were corrected")
    notes: Optional[str] = Field(None, description="Optional user notes or observations")
    location: Optional[ReportLocation] = Field(None, description="Location where dog was photographed")
    model_version: Optional[str] = Field("safepaws-cv-pipeline-v1.2.0", description="Model version at analysis time")


class DogAnalysisReportResponse(DogAnalysisReportCreate):
    report_id: str = Field(..., description="Unique report ID (e.g. SP-AR-2026-XXXX)")
    status: str = Field("confirmed", description="Report confirmation status")
    created_at: str = Field(..., description="ISO 8601 creation timestamp")
    updated_at: str = Field(..., description="ISO 8601 update timestamp")


class TagAssignRequest(BaseModel):
    tag_id: str = Field(..., min_length=2, max_length=36, description="Official SafePaws Ear Tag identifier (e.g. SP1025)")
    actor_id: str = Field(..., description="UID of assigning authority")
    actor_role: str = Field(..., description="Role of assigning authority ('admin', 'veterinary', 'ngo')")
    reason: Optional[str] = Field("Routine field tag registration", description="Reason for tag assignment or replacement")


class LocationUpdateRequest(BaseModel):
    latitude: float = Field(..., description="Observed latitude coordinate")
    longitude: float = Field(..., description="Observed longitude coordinate")
    address: str = Field(..., description="Observed street or landmark address")
    actor_id: str = Field(..., description="UID of reporting observer")



class DogImageSimilarityRequest(BaseModel):
    reported_image: str = Field(..., description="Base64 or URL of currently reported dog photograph")
    registered_image: str = Field(..., description="Base64 or URL of registered dog photograph in registry")
    reported_breed: Optional[str] = Field(None, description="Reported or AI-predicted primary breed")
    registered_breed: Optional[str] = Field(None, description="Registered canine breed from tag profile")
    threshold: Optional[float] = Field(70.0, description="Decision threshold percentage (default 70.0%)")


class DogImageSimilarityResponse(BaseModel):
    similarity_score: float = Field(..., description="Visual similarity score percentage between 0.0 and 100.0")
    is_potential_match: bool = Field(..., description="Whether similarity meets or exceeds threshold (>= 70%)")
    decision: str = Field(..., description="'potential_match', 'different_dogs', or 'unable_to_verify'")
    threshold: float = Field(70.0, description="Configured decision threshold")
    neural_cosine_similarity: float = Field(..., description="MobileNet deep feature embedding cosine similarity (0-1)")
    color_histogram_similarity: float = Field(..., description="Spatial color histogram match (0-1)")
    breed_compatibility_score: float = Field(..., description="Breed semantic compatibility (0-1)")
    summary: str = Field(..., description="Clinically descriptive similarity summary")
