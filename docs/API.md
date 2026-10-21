# SafePaws AI — API Specification

## 1. Computer Vision Service (FastAPI Microservice)

- **Base URL**: `http://localhost:8000` (Local) / `http://10.0.2.2:8000` (Android Emulator)
- **Protocol**: HTTP/1.1 with TLS / CORS enabled

---

### 1.1 Health Check
- **Endpoint**: `GET /api/v1/health` (Alias: `GET /health` or `GET /`)
- **Description**: Returns microservice telemetry, model version, and configured pipeline heads.
- **Response**:
```json
{
  "status": "healthy",
  "service": "SafePaws AI Vision Service",
  "version": "safepaws-cv-pipeline-v1.3.0",
  "pipeline_ready": true,
  "models_configured": {
    "dog_detector": "cv-contour-aspect-detector-v1",
    "breed_classifier": "mobilenet_v3-pariah-heuristic-v1",
    "age_classifier": "cv-proportion-age-estimator-v1",
    "coat_analyzer": "rgb-quantized-color-cluster-v1"
  }
}
```

---

### 1.2 Analyze Dog Image & Attribute Estimation
- **Endpoint**: `POST /api/v1/dogs/analyze` (Alias: `POST /analyze-dog-image`)
- **Content-Type**: `multipart/form-data`
- **Parameters**:
  - `file`: Required `UploadFile` (JPEG, PNG, WebP; Max 10MB).
  - `description`: Optional `string` (Contextual observations).
  - `report_type`: Optional `string` (Incident classification).

- **Sample Request (cURL)**:
```bash
curl -X POST "http://localhost:8000/api/v1/dogs/analyze" \
  -H "Accept: application/json" \
  -F "file=@dog_photo.jpg;type=image/jpeg" \
  -F "description=Adult street dog with slight limp near park gate" \
  -F "report_type=injured_dog"
```

- **Sample Response (200 OK)**:
```json
{
  "dog_detected": true,
  "breed": {
    "label": "Indian Pariah-type",
    "confidence": 0.84,
    "notes": "Phenotypic visual match for indigenous Desi / Pariah canine lineage.",
    "is_uncertain": false
  },
  "age_group": {
    "label": "Adult",
    "confidence": 0.79,
    "notes": "Estimated adult life stage (approx 1 to 5 years).",
    "is_uncertain": false
  },
  "coat_colour": {
    "label": "Brown and white",
    "confidence": 0.91,
    "notes": "Primary coloration: Brown (dominant palette).",
    "is_uncertain": false
  },
  "visible_injury": {
    "label": "Needs manual review",
    "confidence": 0.74,
    "notes": "Preliminary sweep detected potential localized discoloration or reporter noted injury.",
    "is_uncertain": false
  },
  "model_version": "safepaws-cv-pipeline-v1.3.0",
  "needs_review": true,
  "uncertainty_warning": null,
  "analyzed_at": "2026-10-21T17:15:00.000000+00:00",
  "image_quality": {
    "is_acceptable": true,
    "sharpness_score": 0.82,
    "brightness_score": 0.65,
    "lighting": "normal",
    "warnings": []
  },
  "disclaimer": "Preliminary AI visual screening for triage assistance only. Does not constitute medical, veterinary, breed registration, or behavioral diagnosis. Rabies and aggression cannot and must never be diagnosed from visual imagery."
}
```

---

### 1.3 Save User-Confirmed Dog Analysis Report
- **Endpoint**: `POST /api/v1/dogs/reports`
- **Content-Type**: `application/json`
- **Description**: Persists confirmed attributes alongside original AI predictions and user correction tracking.
- **Sample Request**:
```json
{
  "user_id": "usr_9921",
  "image_uri": "file:///storage/emulated/0/DCIM/dog.jpg",
  "original_predictions": {
    "breed": { "label": "Indian Pariah-type", "confidence": 0.84 },
    "age_group": { "label": "Adult", "confidence": 0.79 },
    "coat_colour": { "label": "Brown", "confidence": 0.91 }
  },
  "confirmed_attributes": {
    "breed": "Indian Pariah-type",
    "age_group": "Puppy",
    "coat_colour": "Brown and white",
    "markings": "White chest star"
  },
  "corrections": {
    "breed_corrected": false,
    "age_group_corrected": true,
    "coat_colour_corrected": true
  },
  "notes": "Spotted near metro station gate 2",
  "location": {
    "latitude": 13.0827,
    "longitude": 80.2707,
    "address": "Egmore High Rd, Chennai"
  }
}
```
- **Sample Response (201 Created)**:
```json
{
  "report_id": "SP-AR-2026-88F10B",
  "user_id": "usr_9921",
  "status": "confirmed",
  "created_at": "2026-10-21T18:10:00+00:00",
  "updated_at": "2026-10-21T18:10:00+00:00",
  "confirmed_attributes": { ... },
  "corrections": { ... }
}
```

---

### 1.4 Retrieve Saved Dog Analysis Report
- **Endpoint**: `GET /api/v1/dogs/reports/{report_id}`
- **Response (200 OK)**: Returns the stored report JSON object.
- **Error (404 Not Found)**: Returned if the report ID does not exist.
    "label": "Adult",
    "confidence": 0.78,
    "notes": "Estimated adult life stage (approx 1 to 5 years)."
  },
  "coat_colour": {
    "label": "Brown and white",
    "confidence": 0.92,
    "notes": "Primary coloration: Brown (dominant palette)."
  },
  "visible_injury": {
    "label": "Needs manual review",
    "confidence": 0.74,
    "notes": "Preliminary sweep detected potential localized discoloration or reporter noted injury."
  },
  "model_version": "safepaws-cv-pipeline-v1.2.0",
  "needs_review": true,
  "analyzed_at": "2026-10-21T17:15:00.000000+00:00",
  "image_quality": {
    "is_acceptable": true,
    "sharpness_score": 0.82,
    "brightness_score": 0.65,
    "lighting": "normal",
    "warnings": []
  },
  "disclaimer": "Preliminary AI visual screening for triage assistance only. Does not constitute medical, veterinary, breed registration, or behavioral diagnosis. Rabies and aggression cannot and must never be diagnosed from visual imagery."
}
```

- **Error Codes**:
  - `400 Bad Request`: Empty payload or unreadable stream.
  - `413 Request Entity Too Large`: Image file exceeds 10MB.
  - `415 Unsupported Media Type`: Payload is not a JPEG, PNG, or WebP image.
  - `422 Unprocessable Entity`: Corrupt image header.

---

## 2. Firebase Cloud Functions (Server-Side Logic)

### 2.1 Set User Role (Admin Only)
- **Function Type**: `functions.https.onCall`
- **Authentication**: Required (`role == 'admin'`)
- **Input**:
```json
{
  "targetUserId": "user_xyz123",
  "newRole": "ngo"
}
```
- **Response**:
```json
{
  "success": true,
  "targetUserId": "user_xyz123",
  "newRole": "ngo"
}
```

---

### 2.2 Export Reports Data
- **Function Type**: `functions.https.onCall`
- **Authentication**: Required (`role in ['admin', 'government']`)
- **Output**: Array of report objects with reporter contact details redacted:
```json
{
  "reports": [
    {
      "reportId": "SP-2026-0001",
      "reportType": "stray_sighting",
      "priority": "low",
      "status": "submitted",
      "address": "Anna Nagar East, Chennai",
      "latitude": 13.0827,
      "longitude": 80.2707,
      "reportedBy": "[REDACTED_PRIVACY]",
      "reporterName": "[REDACTED_PRIVACY]",
      "reporterPhone": "[REDACTED_PRIVACY]"
    }
  ],
  "total": 1
}
```
