# 🐾 SafePaws AI

### An AI-Powered Human–Street Dog Conflict Prevention and Welfare Management Platform

**Final Year Project — B.E. / B.Tech Computer Science & Engineering**

---

## 1. Project Overview & Problem Statement

Urban street dog populations often face severe neglect, malnutrition, road accidents, and untreated zoonotic diseases (primarily Rabies). Concurrently, human populations encounter territorial pack aggression, fear of rabies transmission, and dog-bite incidents. 

Existing municipal helplines rely on slow, manual, paper-driven complaint logs without geolocation tracking, real-time photographic triage, or transparent rescue verification.

**SafePaws AI** bridges this gap by unifying citizens, rescue NGOs, registered veterinarians, and municipal authorities into a cohesive, real-time mobile platform following a closed-loop lifecycle:

$$\text{Citizen Identifies/Reports Dog} \longrightarrow \text{QR Identification} \longrightarrow \text{NGO Rescue Dispatch} \longrightarrow \text{Veterinary Clinical Care} \longrightarrow \text{Rabies Vaccination} \longrightarrow \text{Public Adoption} \longrightarrow \text{Resolved}$$

---

## 2. Key Objectives

1. **Rapid Incident Triage:** Empower citizens to report injured, sick, or aggressive dogs in under 60 seconds with GPS geolocation, photographic evidence, and AI pre-screening.
2. **Automated AI Risk Screening:** Provide preliminary visual trauma and risk classification to help municipal desks prioritize critical life-safety and surgical cases.
3. **QR-Based Dog Identity Passport:** Equip community dogs with unique IDs (e.g. `SP-DOG-0001`) and physical QR collars for instant vaccination verification, ownership tracing, and medical history access.
4. **Coordinated Multi-Role Workflow:** Connect Citizens, NGOs, Veterinarians, and Government administrators in real-time through Cloud Firestore.
5. **Rabies Prevention & Herd Immunity:** Track anti-rabies vaccination schedules and Animal Birth Control (ABC) ear-notch records to achieve the 70% WHO herd immunity threshold.
6. **Hotspot GIS Analytics:** Generate spatial maps of bite incidents and pack sightings to optimize municipal sterilisation drives and patrol routes.

---

## 3. Technology Stack

* **Mobile Framework:** React Native with Expo SDK 52 (Managed Workflow)
* **Navigation:** Expo Router v4 (File-based typed routing)
* **Language:** TypeScript (Strict mode enabled)
* **Design System:** Custom SafePaws UI Tokens (Teal `#0D9488`, Emerald `#059669`, Pastel Green `#F0FDF4`)
* **Backend:** Google Firebase
  * **Firebase Authentication:** Role-based identity & email verification
  * **Cloud Firestore:** Real-time NoSQL database
  * **Firebase Storage:** Cloud media uploads for incident evidence
* **Device APIs (Expo):**
  * `expo-camera` (`CameraView` for real-time QR/barcode scanning)
  * `expo-image-picker` (Camera capture and photo library access)
  * `expo-location` (GPS geolocation & reverse geocoding)
  * `@react-native-async-storage/async-storage` (Offline-first persistence & demo fallback)
* **AI Architecture:** Modular AI Service (`IAIService`, `MockAIService`) with transparent automated result disclosures and pluggable FastAPI / TensorFlow Lite endpoints.

---

## 4. Primary User Roles & Capabilities

| Role | Access & Authorization | Key Mobile Capabilities |
| :--- | :--- | :--- |
| **Citizen** | Authenticated Public | 7-Step dog reporting, My Reports tracking timeline, Camera QR scanning, Dog profile lookup, Adoption applications, Vaccination checks, Emergency bite incident reporting. |
| **NGO** | Verified Rescue Organizations | Inbound rescue triage, Accept case, Dispatch rescue van, Live condition logging, Upload rescue photos, Complete rescue. |
| **Veterinary** | Licensed Practitioners | Assigned trauma cases, Clinical diagnosis logs, Antibiotic & surgery records, Anti-rabies vaccine registration, ABC ear-notching. |
| **Government** | Municipal Health Authorities | Citywide KPI analytics, Bite incident hotspot GIS mapping, Case assignment to NGOs and mobile veterinary units. |
| **Admin** | System Administrators | User verification (licensing reviews for NGOs/Vets), account approvals, system health monitoring. |

---

## 5. End-to-End Application Workflow

```text
Splash Screen
    ↓
Login / Registration (Role Selection: Citizen, NGO, Veterinary, Government)
    ↓
Email Verification Status Check
    ↓
Role-Based Navigation:
 ├── Citizen → Citizen Home → 7-Step Report / QR Scanner / Adoption / Vaccine
 ├── NGO → NGO Dashboard → Rescue Cases → Field Status Update → Complete
 ├── Veterinary → Vet Dashboard → Patient Cases → Add Medical/Vaccine Record
 ├── Government → Analytics Dashboard → Case Dispatch → Bite Hotspot Map
 └── Admin → Admin Dashboard → Practitioner Approvals & System Health
```

---

## 6. Multi-Step Report Dog Flow

1. **Step 1: Photo** — Capture live dog photo via camera or select from gallery with preview and retake.
2. **Step 2: Location** — Automatic device GPS acquisition, coordinate pinpointing, and reverse geocoded street address.
3. **Step 3: Details** — Dog nickname, age category, gender, size, color, visible injury flag, vaccination tag flag, sterilization notch, and behavioral observation.
4. **Step 4: Type** — Sighting category (Injured Dog, Dog Bite Incident, Aggressive Pack, Rescue Required, Road Accident, Stray Census).
5. **Step 5: Priority** — Triage level (Low, Medium, High, Emergency) with intelligent auto-elevation for bite and trauma incidents.
6. **Step 6: AI Analysis** — Modular computer vision screening identifying dog presence, trauma probability, risk level, and confidence metrics (*Transparently labeled as Experimental Automated Result*).
7. **Step 7: Review & Submit** — Final summary verification; persists to Firestore and generates readable tracking ID (e.g. `SP-2026-0001`).

---

## 7. Cloud Firestore Schema Structure

```text
users/{uid}
  ├── uid: string
  ├── name: string
  ├── email: string
  ├── phone: string
  ├── role: 'citizen' | 'ngo' | 'veterinary' | 'government' | 'admin'
  ├── isVerified: boolean
  ├── isApproved: boolean
  └── createdAt, updatedAt: timestamp

dogs/{dogId}
  ├── dogId: string (e.g. "SP-DOG-0001")
  ├── name: string
  ├── photoUrl: string
  ├── age, gender, size, color: string
  ├── latitude, longitude: number
  ├── address: string
  ├── healthStatus: 'healthy' | 'injured' | 'sick' | 'critical' | 'under_treatment'
  ├── vaccinationStatus: 'vaccinated' | 'partially_vaccinated' | 'not_vaccinated' | 'due_soon'
  ├── adoptionStatus: 'available' | 'in_process' | 'adopted'
  ├── qrCode: string
  └── sterilizationStatus: boolean

reports/{reportId}
  ├── reportId: string (e.g. "SP-2026-0001")
  ├── reportedBy: string (uid)
  ├── photoUrl: string
  ├── latitude, longitude: number
  ├── address: string
  ├── reportType: string
  ├── priority: 'low' | 'medium' | 'high' | 'emergency'
  ├── dogDetails: map
  ├── aiAnalysis: map
  ├── status: 'submitted' | 'under_review' | 'ngo_assigned' | 'rescue_in_progress' | 'medical_treatment' | 'resolved'
  ├── timeline: array of status transition events
  └── assignedNgo, assignedVeterinarian: string

vaccinations/{vaccinationId}
  ├── vaccinationId: string
  ├── dogId: string
  ├── veterinarianName: string
  ├── vaccineName: string
  ├── vaccinationDate, nextDueDate: string
  └── batchNumber: string

medicalRecords/{recordId}
  ├── recordId: string
  ├── dogId: string
  ├── reportId: string
  ├── diagnosis, treatment, medication: string
  ├── sterilizationDone: boolean
  └── nextVisitDate: string

incidents/{incidentId}
  ├── incidentId: string
  ├── locationAddress: string
  ├── numberOfDogs: number
  ├── injurySeverity: 'minor' | 'moderate' | 'severe' | 'critical'
  └── medicalAttentionSought: boolean
```

---

## 8. Installation & Setup

### Prerequisites
* **Node.js:** v18 or higher (tested on Node v24)
* **npm:** v9+
* **Expo Go App:** Installed on your Android / iOS testing device, or Android Studio Emulator

### Clone & Install Dependencies
```bash
cd SafePaws
npm install
```

### Configure Firebase (Optional)
SafePaws AI includes an intelligent **Dual-Mode Architecture**. If live Firebase credentials are not yet configured, the app runs smoothly with offline local persistence (`AsyncStorage`) and pre-seeded demonstration data.

To connect live Firebase:
1. Create a project at [Firebase Console](https://console.firebase.google.com).
2. Enable **Authentication** (Email/Password), **Cloud Firestore**, and **Firebase Storage**.
3. Create a `.env` file in the root directory:
```env
EXPO_PUBLIC_FIREBASE_API_KEY=your_api_key_here
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
EXPO_PUBLIC_FIREBASE_APP_ID=your_app_id
```

---

## 9. Running the Mobile Application

### Start Expo Metro Bundler
```bash
npx expo start
```

* **On Android Device:** Scan the Metro QR code using the **Expo Go** application.
* **On Android Emulator:** Press `a` in the terminal.
* **On Web Preview:** Press `w` in the terminal.

---

## 10. Project Demonstration Script (Review Presentation Guide)

1. **Step 1: Launch App & Splash Screen**
   * Experience animated SafePaws splash branding: *"Safer Communities. Healthier Paws."*
   * Automatically routes to Login or Citizen Dashboard.
2. **Step 2: Instant Role Demonstration**
   * On the Login screen, notice the **Project Evaluator Quick Access** panel.
   * Tap **Citizen**, **NGO Rescuer**, **Veterinarian**, or **Government** to instantly test the interface from any stakeholder's perspective without manual password typing.
3. **Step 3: End-to-End Citizen Report Flow**
   * Tap **Report a Dog** $\to$ Attach photo $\to$ Verify GPS coordinates $\to$ Enter dog details $\to$ Select incident type $\to$ Review AI analysis triage metrics $\to$ Submit $\to$ Obtain tracking ID (e.g. `SP-2026-0001`).
   * Navigate to **My Reports** to see the newly filed case and its interactive status timeline.
4. **Step 4: QR Code Scanning**
   * Tap **Scan Dog QR** $\to$ Camera opens. For testing on emulator, use sample ID button `SP-DOG-0001` to instantly view Bruno's verified vaccine passport.
5. **Step 5: Adoption & Vaccination**
   * Browse available dogs with gender/vaccine filters.
   * Submit an adoption application with housing environment checks.
   * Check anti-rabies immunity records in the Vaccination registry.
6. **Step 6: NGO Rescue Operations**
   * Switch to NGO persona $\to$ Open the newly submitted case $\to$ Tap **Accept Case** $\to$ Tap **Start Rescue** $\to$ Tap **Transfer to Clinic**.
   * Return to citizen view to see the report status timeline update in real time!
7. **Step 7: Veterinary Treatment & Government Analytics**
   * Switch to Veterinarian $\to$ Log diagnosis, wound care, and Anti-Rabies vaccine.
   * Switch to Government $\to$ Review the 8 public safety KPIs, incident category breakdown, and bite hotspot GIS visualizer.

---

## 11. Codebase Verification & Testing

Verify TypeScript types across all screens and components:
```bash
npx tsc --noEmit
```
Result: `0 errors`.

---

## 12. Future Enhancements

* **Trained On-Device Edge ML:** Integration of custom TensorFlow Lite models directly into Expo via native modules for offline breed and skin condition detection.
* **Automated Geofencing SMS Alerts:** Warning citizens when entering known aggressive pack territory during evening hours.
* **BLE Collar Integration:** Bluetooth Low Energy smart collars with real-time temperature and location telemetry for high-value shelter dogs.
* **Municipal Drone Patrol Interface:** Autonomous drone aerial sweeps for animal census and pack counting in industrial zones.

---

*SafePaws AI — Final Year CSE Project 2026*
