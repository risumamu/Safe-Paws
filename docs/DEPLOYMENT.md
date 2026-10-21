# SafePaws AI — Deployment & Execution Guide

This document provides complete instructions to set up, run, test, and deploy all components of the SafePaws AI platform.

---

## 1. Prerequisites

- **Node.js**: v18.0.0 or higher
- **Python**: v3.10+ (tested on Python 3.11 / 3.14)
- **Expo CLI**: `npm install -g expo-cli`
- **Firebase CLI**: `npm install -g firebase-tools`
- **Git**

---

## 2. Environment Configuration

1. In the repository root, copy the environment template:
```bash
cp .env.example .env
```
2. Configure your Firebase Web App credentials in `.env`:
```env
EXPO_PUBLIC_FIREBASE_API_KEY=AIzaSy...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=safepaws-ai.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=safepaws-ai
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=safepaws-ai.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
EXPO_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef1234567890
EXPO_PUBLIC_AI_SERVICE_URL=http://localhost:8000
```
> **Note**: If `EXPO_PUBLIC_FIREBASE_API_KEY` is omitted, SafePaws automatically enters **Offline / Development Demo Mode** with comprehensive seed datasets.

---

## 3. Running the Python FastAPI Vision Microservice

1. Navigate to the backend directory:
```bash
cd backend/ai_service
```
2. Install Python dependencies:
```bash
pip install -r requirements.txt
```
3. Start the Uvicorn server:
```bash
python -m uvicorn backend.ai_service.main:app --host 0.0.0.0 --port 8000 --reload
```
4. Verify by navigating to `http://localhost:8000/docs` in your browser to interact with the OpenAPI Swagger documentation.

---

## 4. Running the Mobile Application (React Native / Expo)

1. In the root directory, install dependencies:
```bash
npm install
```
2. Start the Expo development server:
```bash
npx expo start -c
```
3. Execution targets:
   - **Android**: Press `a` in the terminal to launch the Android emulator, or scan the QR code using Expo Go on your physical Android phone.
   - **Web**: Press `w` to run in any desktop web browser.
   - **iOS**: Press `i` to launch in Xcode iOS simulator (macOS required).

---

## 5. Running the Automated Test Suites

### 5.1 Python FastAPI Test Suite (Pytest)
```bash
python -m pytest backend/ai_service/tests/test_api.py -v
```

### 5.2 TypeScript Frontend & Logic Test Suite
```bash
npm test
```

### 5.3 Type Checking
```bash
npx tsc --noEmit
```

---

## 6. Deploying Firebase Cloud Functions & Security Rules

1. Log into your Firebase account:
```bash
firebase login
```
2. Select your Firebase project:
```bash
firebase use your-project-id
```
3. Deploy Firestore and Storage security rules:
```bash
firebase deploy --only firestore:rules,storage
```
4. Deploy Cloud Functions:
```bash
cd functions
npm install
npm run build
firebase deploy --only functions
```
