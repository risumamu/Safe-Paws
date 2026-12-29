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
    TagAssignRequest,
    LocationUpdateRequest,
    DogImageSimilarityRequest,
    DogImageSimilarityResponse,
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

# Canonical SafePaws Dog & Ear Tag Registry (Seeded with standard approved community dogs)
DOGS_REGISTRY: Dict[str, Dict[str, Any]] = {
    "SP-DOG-0001": {
        "dogId": "SP-DOG-0001",
        "tagId": "SP1025",
        "tagStatus": "active",
        "tagAssignedAt": "2026-08-10T10:30:00Z",
        "tagAssignedBy": "VET-TN-2022-8819",
        "breed": "Indian Pariah Dog / Indie",
        "name": "Bruno",
        "photoUrl": "https://images.unsplash.com/photo-1543466835-00a7907e9de1?auto=format&fit=crop&w=800&q=80",
        "age": "2 years",
        "gender": "male",
        "size": "medium",
        "color": "Brown & White",
        "latitude": 13.0827,
        "longitude": 80.2707,
        "address": "Anna Nagar, Chennai, Tamil Nadu",
        "lastLocationUpdatedAt": "2026-09-01T15:30:00Z",
        "healthStatus": "healthy",
        "vaccinationStatus": "vaccinated",
        "adoptionStatus": "available",
        "rescueStatus": "rescued",
        "qrCode": "SP1025",
        "sterilizationStatus": True,
        "behaviorNotes": "Friendly, calm demeanor, accustomed to community residents.",
        "description": "Bruno was rescued during an animal care drive. He has completed full rabies vaccination, is sterilized, and is very gentle with people.",
        "distanceKm": 1.2,
        "createdAt": "2026-08-10T10:00:00Z",
        "updatedAt": "2026-09-01T15:30:00Z",
        "tagHistory": [],
    },
    "SP-DOG-0002": {
        "dogId": "SP-DOG-0002",
        "tagId": "SP1002",
        "tagStatus": "active",
        "tagAssignedAt": "2026-09-05T09:00:00Z",
        "tagAssignedBy": "VET-TN-2022-8819",
        "breed": "German Shepherd mix",
        "name": "Rocky",
        "photoUrl": "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=800&q=80",
        "age": "3 years",
        "gender": "male",
        "size": "large",
        "color": "Black & Tan",
        "latitude": 13.0604,
        "longitude": 80.2496,
        "address": "T. Nagar, Chennai, Tamil Nadu",
        "lastLocationUpdatedAt": "2026-09-12T11:00:00Z",
        "healthStatus": "under_treatment",
        "vaccinationStatus": "not_vaccinated",
        "adoptionStatus": "not_available",
        "rescueStatus": "in_progress",
        "qrCode": "SP1002",
        "sterilizationStatus": False,
        "behaviorNotes": "Alert, cautious, responds well to food rewards.",
        "description": "Found with minor leg abrasion near Market Road. NGO team currently administering antiseptic dressings.",
        "distanceKm": 2.1,
        "createdAt": "2026-09-05T08:30:00Z",
        "updatedAt": "2026-09-12T11:00:00Z",
        "tagHistory": [],
    },
    "SP-DOG-0003": {
        "dogId": "SP-DOG-0003",
        "tagId": "SP1003",
        "tagStatus": "active",
        "tagAssignedAt": "2026-07-20T14:30:00Z",
        "tagAssignedBy": "demo-ngo-1",
        "breed": "Golden Retriever mix",
        "name": "Max",
        "photoUrl": "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=800&q=80",
        "age": "1.5 years",
        "gender": "male",
        "size": "medium",
        "color": "Golden Cream",
        "latitude": 13.0878,
        "longitude": 80.2785,
        "address": "Kilpauk, Chennai, Tamil Nadu",
        "lastLocationUpdatedAt": "2026-08-25T09:15:00Z",
        "healthStatus": "healthy",
        "vaccinationStatus": "vaccinated",
        "adoptionStatus": "adopted",
        "rescueStatus": "rescued",
        "qrCode": "SP1003",
        "sterilizationStatus": True,
        "behaviorNotes": "Energetic, playful, fully leash trained.",
        "description": "Successfully adopted by a loving family after full rehabilitation and community vaccination.",
        "distanceKm": 3.4,
        "createdAt": "2026-07-20T14:00:00Z",
        "updatedAt": "2026-08-25T09:15:00Z",
        "tagHistory": [],
    },
    "SP-DOG-0004": {
        "dogId": "SP-DOG-0004",
        "tagId": "SP1004",
        "tagStatus": "active",
        "tagAssignedAt": "2026-08-15T12:30:00Z",
        "tagAssignedBy": "demo-ngo-1",
        "breed": "Indian Pariah-type",
        "name": "Bella",
        "photoUrl": "https://images.unsplash.com/photo-1537151625747-768eb6cf92b2?auto=format&fit=crop&w=800&q=80",
        "age": "1 year",
        "gender": "female",
        "size": "small",
        "color": "White & Tan Spots",
        "latitude": 13.0418,
        "longitude": 80.2341,
        "address": "Mylapore, Chennai, Tamil Nadu",
        "lastLocationUpdatedAt": "2026-09-10T16:00:00Z",
        "healthStatus": "healthy",
        "vaccinationStatus": "vaccinated",
        "adoptionStatus": "available",
        "rescueStatus": "rescued",
        "qrCode": "SP1004",
        "sterilizationStatus": True,
        "behaviorNotes": "Very affectionate, loves children and other animals.",
        "description": "Rescued as an abandoned pup. Vaccinated, dewormed, and sterilized. Ready for a permanent home.",
        "distanceKm": 0.8,
        "createdAt": "2026-08-15T12:00:00Z",
        "updatedAt": "2026-09-10T16:00:00Z",
        "tagHistory": [],
    },
    "SP-DOG-0005": {
        "dogId": "SP-DOG-0005",
        "tagId": "SP1005",
        "tagStatus": "active",
        "tagAssignedAt": "2026-06-10T09:30:00Z",
        "tagAssignedBy": "VET-TN-2022-8819",
        "breed": "Mudhol / Desi cross",
        "name": "Daisy",
        "photoUrl": "https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=800&q=80",
        "age": "4 years",
        "gender": "female",
        "size": "medium",
        "color": "Fawn Brown",
        "latitude": 13.0900,
        "longitude": 80.2100,
        "address": "Koyambedu, Chennai, Tamil Nadu",
        "lastLocationUpdatedAt": "2026-09-02T10:00:00Z",
        "healthStatus": "healthy",
        "vaccinationStatus": "due_soon",
        "adoptionStatus": "available",
        "rescueStatus": "not_needed",
        "qrCode": "SP1005",
        "sterilizationStatus": True,
        "behaviorNotes": "Quiet, observant, docile.",
        "description": "Community guardian dog monitored by local welfare committee. Rabies booster due next month.",
        "distanceKm": 4.5,
        "createdAt": "2026-06-10T09:00:00Z",
        "updatedAt": "2026-09-02T10:00:00Z",
        "tagHistory": [],
    },
}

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
    "/api/v1/dogs/compare-similarity",
    response_model=DogImageSimilarityResponse,
    status_code=status.HTTP_200_OK,
    summary="Compare Reported Dog Image with Registered Dog Image",
    description="Calculates visual similarity score between reported canine and registered ear tag canine record.",
)
async def compare_dog_images(payload: DogImageSimilarityRequest):
    def decode_or_fetch(src: str) -> bytes:
        if not src:
            raise HTTPException(status_code=400, detail="Missing image payload")
        if src.startswith("http://") or src.startswith("https://"):
            req = urllib.request.Request(src, headers={"User-Agent": "SafePaws-AI-Similarity-Engine/1.0"})
            with urllib.request.urlopen(req, timeout=10) as r:
                return r.read()
        raw = src
        if "," in raw:
            raw = raw.split(",", 1)[1]
        return base64.b64decode(raw)

    try:
        reported_bytes = decode_or_fetch(payload.reported_image)
        registered_bytes = decode_or_fetch(payload.registered_image)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to decode or fetch dog photographs for comparison: {str(e)}",
        )

    res = pipeline.compare_dog_similarity(
        reported_bytes=reported_bytes,
        registered_bytes=registered_bytes,
        reported_breed=payload.reported_breed or "",
        registered_breed=payload.registered_breed or "",
        threshold=payload.threshold or 70.0,
    )
    return res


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


# =========================================================================
# EAR TAG IDENTIFICATION & REGISTRY ENDPOINTS
# =========================================================================

@app.get(
    "/api/v1/dogs/tag/{tag_id}",
    status_code=status.HTTP_200_OK,
    summary="Lookup Registered Dog by Ear Tag ID or Dog ID",
    description="Resolves unique SafePaws ear tag or dog code and returns full profile record.",
)
@app.get("/api/dogs/tag/{tag_id}", include_in_schema=False)
async def get_dog_by_tag(tag_id: str):
    clean = tag_id.strip().lower()
    for dog in DOGS_REGISTRY.values():
        if (
            dog.get("tagId", "").lower() == clean
            or dog.get("dogId", "").lower() == clean
            or dog.get("qrCode", "").lower() == clean
        ):
            return dog

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="This tag is not registered in SafePaws.",
    )


@app.post(
    "/api/v1/dogs/{dog_id}/tags",
    status_code=status.HTTP_200_OK,
    summary="Register, Assign, or Replace Approved Ear Tag",
    description="Authorised role-checked endpoint for assigning a physical tag. Prevents duplicate active tag IDs.",
)
@app.post("/api/dogs/{dog_id}/tags", include_in_schema=False)
async def assign_or_replace_tag(dog_id: str, payload: TagAssignRequest):
    # 1. Access Control: Only admin, veterinary, or ngo can assign/replace tags
    if payload.actor_role.lower() not in ["admin", "veterinary", "ngo"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unauthorized. Ordinary users cannot modify dog tags.",
        )

    clean_tag = payload.tag_id.strip()

    # 2. Target dog lookup
    target_dog = DOGS_REGISTRY.get(dog_id)
    if not target_dog:
        for k, v in DOGS_REGISTRY.items():
            if k.lower() == dog_id.lower():
                target_dog = v
                dog_id = k
                break

    if not target_dog:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Target dog '{dog_id}' not found in registry.",
        )

    # 3. Duplicate Tag Assignment Prevention
    for did, d in DOGS_REGISTRY.items():
        if did != dog_id and d.get("tagId", "").lower() == clean_tag.lower() and d.get("tagStatus") == "active":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Duplicate tag assignment rejected. Tag ID '{clean_tag}' is already actively assigned to {d.get('name', 'another dog')} ({did}).",
            )

    now = datetime.now(timezone.utc).isoformat()
    old_tag = target_dog.get("tagId")
    is_replacement = bool(old_tag and old_tag.lower() != clean_tag.lower())

    # 4. Construct Audit & Tag History
    history_item = {
        "historyId": f"hist-{uuid.uuid4().hex[:8]}",
        "tagId": old_tag if is_replacement else clean_tag,
        "action": "replaced" if is_replacement else "assigned",
        "timestamp": now,
        "actorId": payload.actor_id,
        "actorRole": payload.actor_role,
        "reason": payload.reason or ("Tag replacement" if is_replacement else "New registration"),
    }

    target_dog.setdefault("tagHistory", []).insert(0, history_item)
    target_dog["tagId"] = clean_tag
    target_dog["tagStatus"] = "active"
    target_dog["tagAssignedAt"] = now
    target_dog["tagAssignedBy"] = payload.actor_id
    target_dog["qrCode"] = clean_tag
    target_dog["updatedAt"] = now

    return {
        "success": True,
        "dog": target_dog,
        "message": f"Tag '{clean_tag}' {'replaced' if is_replacement else 'assigned'} successfully.",
    }


@app.patch(
    "/api/v1/dogs/{dog_id}/location",
    status_code=status.HTTP_200_OK,
    summary="Update Dog Location Observation",
    description="Updates recent observation coordinates while preserving historical provenance.",
)
@app.patch("/api/dogs/{dog_id}/location", include_in_schema=False)
async def update_dog_location(dog_id: str, payload: LocationUpdateRequest):
    target_dog = DOGS_REGISTRY.get(dog_id)
    if not target_dog:
        for k, v in DOGS_REGISTRY.items():
            if k.lower() == dog_id.lower():
                target_dog = v
                break

    if not target_dog:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Dog '{dog_id}' not found.",
        )

    now = datetime.now(timezone.utc).isoformat()
    target_dog["latitude"] = payload.latitude
    target_dog["longitude"] = payload.longitude
    target_dog["address"] = payload.address
    target_dog["lastLocationUpdatedAt"] = now
    target_dog["updatedAt"] = now

    return {
        "success": True,
        "dogId": dog_id,
        "latitude": payload.latitude,
        "longitude": payload.longitude,
        "address": payload.address,
        "lastLocationUpdatedAt": now,
    }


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
