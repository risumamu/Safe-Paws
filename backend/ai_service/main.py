"""
SafePaws AI — FastAPI Vision Microservice
Provides RESTful visual inference for street dog identification, age group estimation,
coat coloration analysis, image quality scoring, and preliminary trauma triage.
"""

from typing import Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .models import AIAnalysisResponse, HealthStatusResponse
from .pipeline import pipeline, MODEL_VERSION

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB maximum
ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}

app = FastAPI(
    title="SafePaws AI Vision Service",
    description="Computer vision microservice for street dog welfare triage and classification.",
    version="1.2.0",
)

# Enable CORS for local and staging Expo / React Native instances
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", response_model=HealthStatusResponse)
@app.get("/health", response_model=HealthStatusResponse)
async def health_check():
    """
    Service health check and telemetry endpoint.
    """
    return HealthStatusResponse(
        status="healthy",
        service="SafePaws AI Vision Service",
        version=MODEL_VERSION,
        pipeline_ready=True,
    )


@app.post(
    "/analyze-dog-image",
    response_model=AIAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze Street Dog Photograph",
    description="Extracts phenotypic traits, coat color, estimated life stage, and visual trauma triage flags.",
)
async def analyze_dog_image(
    file: UploadFile = File(..., description="JPEG, PNG, or WebP photograph of the street dog"),
    description: Optional[str] = Form(None, description="Optional incident description notes"),
    report_type: Optional[str] = Form(None, description="Optional incident category"),
):
    # 1. Validate MIME Content-Type
    content_type = file.content_type or ""
    if content_type.lower() not in ALLOWED_MIME_TYPES and not file.filename.lower().endswith(('.jpg', '.jpeg', '.png', '.webp')):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported image format '{content_type}'. Please upload a JPEG, PNG, or WebP photograph.",
        )

    # 2. Read bytes and enforce size bounds
    try:
        contents = await file.read()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read upload payload: {str(e)}",
        )

    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The uploaded image file is empty.",
        )

    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum permissible size of {MAX_FILE_SIZE_BYTES // (1024 * 1024)}MB.",
        )

    # 3. Execute vision pipeline (without logging raw image payload)
    try:
        result = pipeline.analyze(
            image_bytes=contents,
            description=description or "",
            report_type=report_type or "",
        )
        return result
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(ve),
        )
    except Exception as err:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred inside the vision inference pipeline.",
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.ai_service.main:app", host="0.0.0.0", port=8000, reload=True)
