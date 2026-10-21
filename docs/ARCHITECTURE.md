# SafePaws AI — System Architecture & Technical Specification

## 1. Executive Summary

**SafePaws AI** is an intelligent, multi-tier mobile platform engineered to address street dog welfare, prevent human–dog conflicts, manage rabies mitigation protocols, and coordinate municipal animal control and NGO rescue operations.

The system integrates:
- A cross-platform **React Native / Expo** mobile client with role-based dashboards (Citizen, NGO Rescuer, Veterinarian, Municipal Administrator).
- A modular **Python FastAPI** computer vision microservice (`backend/ai_service/`) for phenotypic classification, coat color extraction, and visible trauma triage.
- A serverless **Firebase Cloud Functions & Firestore** backend for real-time synchronization, server-side role validation, audit trails, and push notifications.

---

## 2. Multi-Tier System Topology

```
+-----------------------------------------------------------------------------------+
|                            MOBILE CLIENT (Expo / React Native)                    |
|                                                                                   |
|  +--------------------+  +--------------------+  +-----------------------------+  |
|  | Citizen Dashboard  |  | Rescuer / NGO Desk |  | Veterinary & Admin Portals  |  |
|  +--------------------+  +--------------------+  +-----------------------------+  |
|            |                        |                           |                 |
|  +-----------------------------------------------------------------------------+  |
|  | Multi-Tier Location Service (GPS + OSM Nominatim + BigDataCloud Geocoding)  |  |
|  +-----------------------------------------------------------------------------+  |
|            |                                                    |                 |
|            v                                                    v                 |
|  +--------------------+                              +---------------------+      |
|  | Vision AI Client   |                              | Firebase Client SDK |      |
|  +--------------------+                              +---------------------+      |
+------------|----------------------------------------------------|-----------------+
             |                                                    |
             | HTTP (multipart/form-data)                         | WebSocket / TLS
             v                                                    v
+-----------------------------+               +-------------------------------------+
|   FASTAPI AI VISION SERVICE |               |          GOOGLE FIREBASE            |
| (Python 3.11+ / Uvicorn)    |               |                                     |
|                             |               |  +-------------------------------+  |
| - POST /analyze-dog-image   |               |  | Cloud Firestore (8 Colls)     |  |
| - Image Quality Scoring     |               |  +-------------------------------+  |
| - Breed / Phenotype Heuristics              |  | Cloud Storage (Binary Media)  |  |
| - Life Stage Estimation     |               |  +-------------------------------+  |
| - Visible Wound Triage      |               |  | Cloud Functions (Node/TS)     |  |
|                             |               |  | - onReportCreated             |  |
+-----------------------------+               |  | - onReportStatusChanged       |  |
                                              |  | - onBiteIncidentReported      |  |
                                              |  | - setUserRole (Auth Gate)     |  |
                                              |  +-------------------------------+  |
                                              +-------------------------------------+
```

---

## 3. Data Models & Firestore Schema

SafePaws AI utilizes a relational-style document schema across 8 primary Firestore collections:

### 3.1 `users`
- `uid`: Unique identifier matching Firebase Auth.
- `name`: Full name.
- `email`: Verified contact email.
- `phone`: Contact telephone.
- `role`: Role string (`'citizen' | 'ngo' | 'veterinary' | 'government' | 'admin'`).
- `organization`: NGO affiliation, veterinary clinic, or municipal department name.
- `isVerified`: Verification badge boolean.
- `createdAt` / `updatedAt`: ISO 8601 timestamps.

### 3.2 `reports`
- `reportId`: Formatted ID (`SP-YYYY-XXXX`).
- `reportedBy`: Reporter UID.
- `photoUrl`: Cloud Storage HTTPS URL.
- `latitude` / `longitude`: Exact decimal coordinates.
- `address`: Resolved human-readable street address.
- `reportType`: `'stray_sighting' | 'injured_dog' | 'sick_dog' | 'aggressive_dog' | 'dog_bite' | 'accident' | 'rescue_required' | 'other'`.
- `priority`: `'low' | 'medium' | 'high' | 'emergency'`.
- `dogDetails`: Dog attributes (approximateAge, size, color, visibleInjury, vaccinationTagVisible, sterilizationStatus).
- `aiAnalysis`: Structured AI prediction response.
- `status`: `'submitted' | 'under_review' | 'ngo_assigned' | 'rescue_in_progress' | 'medical_treatment' | 'resolved' | 'rejected'`.
- `assignedNgo`: Rescuer or NGO team name.
- `assignedVeterinarian`: Clinician assigned.
- `timeline`: Array of `StatusTimelineEvent` tracking lifecycle history.

### 3.3 `dogs`
- `dogId`: Unique census identifier (`SP-DOG-XXXX`).
- `name` / `nickname`: Identification alias.
- `photoUrl`: Profile image URL.
- `breed`: Estimated breed or phenotypic lineage.
- `age`: Life stage group.
- `healthStatus`: `'healthy' | 'injured' | 'sick' | 'critical' | 'under_treatment'`.
- `vaccinationStatus`: `'vaccinated' | 'partially_vaccinated' | 'not_vaccinated' | 'due_soon' | 'expired'`.
- `rabiesVaccinated`: Boolean confirmation.
- `sterilized`: Ear-notch sterilization confirmation.
- `lastLocation`: Address string and coordinates.

### 3.4 `incidents`
- `incidentId`: Unique emergency incident code (`SP-INC-XXXX`).
- `reportedBy`: Reporter UID.
- `incidentDate`: Incident date and time.
- `locationAddress`: Street address where incident occurred.
- `latitude` / `longitude`: Location coordinates.
- `numberOfDogs`: Dogs involved in incident.
- `injurySeverity`: `'minor' | 'moderate' | 'severe' | 'critical'`.
- `medicalAttentionSought`: Whether victim received PEP/tetanus care.
- `status`: `'reported' | 'investigating' | 'quarantined' | 'closed'`.

### 3.5 `vaccinations`
- `vaccineId`: Vaccine record identifier.
- `dogId`: Related dog record ID.
- `vaccineType`: E.g. `'Rabies (Rabisin)' | 'DHPPiL 7-in-1'`.
- `administeredDate`: Administration timestamp.
- `nextDueDate`: Next booster due date.
- `veterinarian`: Administering veterinary surgeon.
- `certificateUrl`: Official vaccination certificate / card scan.

### 3.6 `adoptionApplications`
- `applicationId`: Unique application code.
- `dogId`: Targeted dog ID.
- `applicantId`: Adopter UID.
- `applicantName`, `phone`, `housingType`, `priorExperience`.
- `status`: `'submitted' | 'screening' | 'home_check' | 'approved' | 'rejected'`.

### 3.7 `notifications`
- `notificationId`: Generated document ID.
- `userId`: Recipient UID.
- `title` / `body`: Push / in-app notification text.
- `type`: E.g. `'status_update' | 'emergency_bite' | 'rescue_assigned'`.
- `read`: Read state boolean.
- `createdAt`: Timestamp.

### 3.8 `auditLogs`
- `logId`: Tamper-proof log ID.
- `action`: E.g. `'USER_ROLE_UPDATED' | 'REPORT_CREATED' | 'EMERGENCY_BITE_REPORTED'`.
- `targetId` / `targetCollection`: Modified resource.
- `actorId` / `actorRole`: User who initiated action.
- `timestamp`: Server timestamp.

---

## 4. Security & Privacy Architecture

1. **Role-Based Access Control (RBAC)**:
   - Four distinct privilege tiers: Citizen, Rescuer/NGO, Veterinary, Administrator/Government.
   - Privileged operations (role updates, incident status modifications, clinical records) are enforced at the Firestore Security Rules layer and Cloud Functions layer.
2. **PII Redaction & Privacy-Preserving GIS**:
   - Exact reporter contact details (phone number, name) are stripped from public maps and bulk export endpoints.
   - Public maps visualize incident clusters and welfare statuses without revealing private citizen identities.
3. **Pluggable AI Safeguards**:
   - The AI vision service explicitly adheres to ethical welfare standards: it **never** claims to diagnose rabies or confirm aggression from a photograph.
   - Every AI attribute must be editable and confirmable by the human user.
