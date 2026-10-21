# SafePaws AI — API Specification

## 1. Computer Vision Service (FastAPI Microservice)

- **Base URL**: `http://localhost:8000` (Local) / `http://10.0.2.2:8000` (Android Emulator)
- **Protocol**: HTTP/1.1 with TLS / CORS enabled

---

### 1.1 Health Check
- **Endpoint**: `GET /health` or `GET /`
- **Description**: Returns microservice telemetry and model status.
- **Response**:
```json
{
  "status": "healthy",
  "service": "SafePaws AI Vision Service",
  "version": "safepaws-cv-pipeline-v1.2.0",
  "pipeline_ready": true
}
```

---

### 1.2 Analyze Dog Image
- **Endpoint**: `POST /analyze-dog-image`
- **Content-Type**: `multipart/form-data`
- **Parameters**:
  - `file`: Required `UploadFile` (JPEG, PNG, WebP; Max 10MB).
  - `description`: Optional `string` (Contextual observations).
  - `report_type`: Optional `string` (Incident classification).

- **Sample Request (cURL)**:
```bash
curl -X POST "http://localhost:8000/analyze-dog-image" \
  -H "Accept: application/json" \
  -F "file=@dog_photo.jpg;type=image/jpeg" \
  -F "description=Adult street dog with slight limp near park gate" \
  -F "report_type=injured_dog"
```

- **Sample Response (200 OK)**:
```json
{
  "breed": {
    "label": "Indian Pariah Dog / mixed breed",
    "confidence": 0.84,
    "notes": "Phenotypic visual match for indigenous Desi / Pariah crossbreed."
  },
  "age_group": {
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
