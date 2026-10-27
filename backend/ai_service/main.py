"""
SafePaws AI — FastAPI Vision Microservice
Provides RESTful visual inference for street dog identification, age group estimation,
coat coloration analysis, image quality scoring, uncertainty telemetry, and report storage.
"""

from datetime import datetime, timezone
import uuid
import os
import base64
import urllib.request
import urllib.parse
import json
from typing import Optional, List, Dict
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from .models import (
    AIAnalysisResponse,
    HealthStatusResponse,
    DogAnalysisReportCreate,
    DogAnalysisReportResponse,
    Base64AnalysisRequest,
)
from .pipeline import pipeline, MODEL_VERSION

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB maximum
ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}

# In-memory storage for saved dog analysis reports
REPORTS_DB: Dict[str, DogAnalysisReportResponse] = {}

app = FastAPI(
    title="SafePaws AI Vision Service",
    description="Computer vision microservice for street dog welfare triage and classification.",
    version="1.3.0",
)

# Enable CORS for local and staging Expo / React Native instances
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve Leaflet assets locally for zero-latency, fail-safe map rendering
_leaflet_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "node_modules", "leaflet", "dist"))
if os.path.isdir(_leaflet_dist):
    app.mount("/static/leaflet", StaticFiles(directory=_leaflet_dist), name="leaflet")


@app.get("/", response_model=HealthStatusResponse)
@app.get("/health", response_model=HealthStatusResponse)
@app.get("/api/v1/health", response_model=HealthStatusResponse)
async def health_check():
    """
    Service health check and model availability telemetry.
    """
    return HealthStatusResponse(
        status="healthy",
        service="SafePaws AI Vision Service",
        version=MODEL_VERSION,
        pipeline_ready=True,
    )


@app.post(
    "/api/v1/dogs/analyze",
    response_model=AIAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze Dog Photograph & Estimate Attributes",
    description="Validates image and estimates breed/type, age group, coat color, and triage metrics.",
)
@app.post(
    "/analyze-dog-image",
    response_model=AIAnalysisResponse,
    status_code=status.HTTP_200_OK,
    include_in_schema=False,
)
async def analyze_dog_image(
    file: UploadFile = File(..., description="JPEG, PNG, or WebP photograph of the street dog"),
    description: Optional[str] = Form(None, description="Optional incident description notes"),
    report_type: Optional[str] = Form(None, description="Optional incident category"),
):
    # 1. Validate MIME Content-Type
    content_type = file.content_type or ""
    filename = (file.filename or "").lower()
    valid_ext = filename.endswith(('.jpg', '.jpeg', '.png', '.webp'))

    if content_type.lower() not in ALLOWED_MIME_TYPES and not valid_ext:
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

    # 3. Execute vision pipeline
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


@app.post(
    "/api/v1/dogs/analyze-base64",
    response_model=AIAnalysisResponse,
    status_code=status.HTTP_200_OK,
    summary="Analyze Dog Image via Base64 JSON Payload",
    description="Accepts base64 encoded image string, ideal for cross-platform React Native and mobile networks.",
)
async def analyze_dog_image_base64(payload: Base64AnalysisRequest):
    raw_str = payload.image_base64
    if "," in raw_str:
        raw_str = raw_str.split(",", 1)[1]
    try:
        image_bytes = base64.b64decode(raw_str)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid base64 payload: {str(e)}",
        )
    if len(image_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The decoded image payload is empty.",
        )
    if len(image_bytes) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum permissible size of {MAX_FILE_SIZE_BYTES // (1024 * 1024)}MB.",
        )
    try:
        return pipeline.analyze(
            image_bytes=image_bytes,
            description=payload.description or "",
            report_type=payload.report_type or "",
        )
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


@app.post(
    "/api/v1/dogs/reports",
    response_model=DogAnalysisReportResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Save User-Confirmed Dog Analysis Report",
    description="Saves confirmed dog attributes alongside original AI predictions and user correction flags.",
)
async def create_dog_analysis_report(payload: DogAnalysisReportCreate):
    """
    Stores confirmed attributes separately from original AI predictions.
    Preserves auditability of corrections.
    """
    now = datetime.now(timezone.utc).isoformat()
    random_suffix = uuid.uuid4().hex[:6].upper()
    report_id = f"SP-AR-{datetime.now().year}-{random_suffix}"

    report = DogAnalysisReportResponse(
        report_id=report_id,
        user_id=payload.user_id,
        image_uri=payload.image_uri,
        image_url=payload.image_url,
        original_predictions=payload.original_predictions,
        confirmed_attributes=payload.confirmed_attributes,
        corrections=payload.corrections,
        notes=payload.notes,
        location=payload.location,
        model_version=payload.model_version or MODEL_VERSION,
        status="confirmed",
        created_at=now,
        updated_at=now,
    )

    REPORTS_DB[report_id] = report
    return report


@app.get(
    "/api/v1/dogs/reports/{report_id}",
    response_model=DogAnalysisReportResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve Saved Dog Analysis Report",
)
async def get_dog_analysis_report(report_id: str):
    """
    Retrieves a confirmed report by its unique ID.
    """
    if report_id not in REPORTS_DB:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Report '{report_id}' not found.",
        )
    return REPORTS_DB[report_id]


@app.get(
    "/api/v1/dogs/reports",
    response_model=List[DogAnalysisReportResponse],
    status_code=status.HTTP_200_OK,
    summary="List Saved Dog Analysis Reports",
)
async def list_dog_analysis_reports():
    """
    Lists all saved dog analysis reports.
    """
    return list(REPORTS_DB.values())


@app.get(
    "/api/v1/location/search",
    status_code=status.HTTP_200_OK,
    summary="Worldwide High-Precision Location & Street Search",
)
async def search_worldwide_location(q: str = Query(..., min_length=2)):
    """
    Worldwide geocoding proxy with smart query normalization for streets, towns, houses, and landmarks.
    Avoids browser CORS restrictions and rate limits.
    """
    trimmed = q.strip()
    results = []

    words = trimmed.split()
    subqueries = [trimmed]
    filtered = [w for w in words if w.lower() not in ['street', 'st', 'road', 'rd', 'lane', 'ln', 'house', 'nagar', 'avenue', 'near']]
    if filtered and len(filtered) < len(words):
        subqueries.append(' '.join(filtered))

    for query_variant in subqueries:
        try:
            url = f"https://nominatim.openstreetmap.org/search?q={urllib.parse.quote(query_variant)}&format=jsonv2&addressdetails=1&limit=6"
            req = urllib.request.Request(url, headers={"User-Agent": "SafePaws-App/1.0 (contact@safepaws.org)"})
            with urllib.request.urlopen(req, timeout=5) as res:
                items = json.loads(res.read().decode())
                if items:
                    for it in items:
                        addr = it.get("address", {})
                        city = addr.get("city") or addr.get("town") or addr.get("village") or addr.get("county") or ""
                        results.append({
                            "displayName": it.get("display_name"),
                            "shortName": it.get("name") or city or it.get("display_name", "").split(",")[0],
                            "latitude": float(it.get("lat")),
                            "longitude": float(it.get("lon")),
                            "city": city,
                            "country": addr.get("country", ""),
                        })
                    break
        except Exception:
            pass

    # If Nominatim returned no results, fallback to Photon (Fuzzy Worldwide Street/House Geocoder)
    if not results:
        try:
            url = f"https://photon.komoot.io/api/?q={urllib.parse.quote(trimmed)}&limit=6"
            req = urllib.request.Request(url, headers={"User-Agent": "SafePaws-App/1.0 (contact@safepaws.org)"})
            with urllib.request.urlopen(req, timeout=5) as res:
                data = json.loads(res.read().decode())
                for feat in data.get("features", []):
                    props = feat.get("properties", {})
                    geom = feat.get("geometry", {})
                    coords = geom.get("coordinates", [])
                    if len(coords) >= 2:
                        lon, lat = coords[0], coords[1]
                        name = props.get("name") or props.get("street") or props.get("city") or ""
                        city = props.get("city") or props.get("county") or ""
                        state = props.get("state") or ""
                        country = props.get("country") or ""
                        parts = [p for p in [name, props.get("street"), city, state, country] if p]
                        display_name = ", ".join(dict.fromkeys(parts)) or name
                        results.append({
                            "displayName": display_name,
                            "shortName": name or city or display_name.split(",")[0],
                            "latitude": float(lat),
                            "longitude": float(lon),
                            "city": city,
                            "country": country,
                        })
        except Exception:
            pass

    return results


@app.get(
    "/api/v1/location/reverse",
    status_code=status.HTTP_200_OK,
    summary="Reverse Geocode Coordinates to Exact House / Street Address",
)
async def reverse_geocode_location(lat: float = Query(...), lon: float = Query(...)):
    """
    Reverse geocodes coordinates to a clean human-readable street address.
    """
    # Tier 1: Nominatim at high zoom (zoom 18 for street / house level)
    try:
        url = f"https://nominatim.openstreetmap.org/reverse?lat={lat}&lon={lon}&format=jsonv2&addressdetails=1&zoom=18"
        req = urllib.request.Request(url, headers={"User-Agent": "SafePaws-App/1.0 (contact@safepaws.org)"})
        with urllib.request.urlopen(req, timeout=5) as res:
            data = json.loads(res.read().decode())
            display_name = data.get("display_name", "")
            if display_name:
                return {
                    "address": display_name,
                    "latitude": lat,
                    "longitude": lon,
                }
    except Exception:
        pass

    # Tier 2: BigDataCloud reverse geocode fallback
    try:
        url = f"https://api.bigdatacloud.net/data/reverse-geocode-client?latitude={lat}&longitude={lon}&localityLanguage=en"
        with urllib.request.urlopen(url, timeout=4) as res:
            bdc = json.loads(res.read().decode())
            loc = bdc.get("locality") or bdc.get("city") or ""
            sub = bdc.get("principalSubdivision") or ""
            cname = bdc.get("countryName") or ""
            parts = [p for p in [loc, sub, cname] if p]
            if parts:
                return {
                    "address": ", ".join(parts),
                    "latitude": lat,
                    "longitude": lon,
                }
    except Exception:
        pass

    return {
        "address": f"Sighting Location ({abs(lat):.4f}°, {abs(lon):.4f}°)",
        "latitude": lat,
        "longitude": lon,
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.ai_service.main:app", host="0.0.0.0", port=8000, reload=True)
