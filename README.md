<div align="center">

# 🫀 PRANA

**Consent-gated Electronic Health Records for patients, doctors, and hospitals.**

A prototype EHR (electronic health record) system where patients control who sees their medical records — access is granted through explicit, time-bound consent (QR or patient ID), every access is audit-logged, and role-based guards separate patient, doctor, hospital, and admin portals.

<br />

<img src="https://img.shields.io/badge/Node.js-ESM-339933?logo=node.js&logoColor=white" alt="Node.js ESM" />
<img src="https://img.shields.io/badge/Express.js-4.x-000000?logo=express&logoColor=white" alt="Express.js" />
<img src="https://img.shields.io/badge/MongoDB-Mongoose-4EA94B?logo=mongodb&logoColor=white" alt="MongoDB Mongoose" />
<img src="https://img.shields.io/badge/Zod-3.x-3E6877" alt="Zod" />
<img src="https://img.shields.io/badge/Cloudinary-2.x-FF7F50" alt="Cloudinary" />
<img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" alt="React 18" />
<img src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" alt="Vite" />
<img src="https://img.shields.io/badge/TailwindCSS-3-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />

<br />
<br />

[Backend](./backend) • [Frontend](./frontend) • [API Endpoints](#api-endpoints-overview) • [Security & Privacy](#security--privacy-notes)

</div>

---

## Overview

**PRANA** (Sanskrit for "breath / life force") is a role-based electronic health record prototype built as a decoupled Node.js/Express backend and a React/Vite frontend.

**Who uses it:**

| Role | What they do in PRANA |
|------|-----------------------|
| **Patient** | Registers/logs in with a backend-generated `patientId`, views their records timeline, generates consent QR codes, manages doctor/hospital consent grants and revocations, and maintains their own emergency summary (blood group, allergies, chronic conditions, emergency contact). |
| **Doctor** | Registers/logs in with `docId`, applies to PRANA-verified hospitals, requests patient consent via QR scan or `patient_id`, then creates/edits clinical visit records (diagnosis, problems, structured medications, tests, report summary, Cloudinary image uploads) under active, consent-gated access. |
| **Hospital** | Registers/logs in with `hospitalId`, goes through admin-driven PRANA verification, manages doctor affiliation requests (approve/reject/revoke), and views patients who have granted it record access. |
| **Admin** | Logs in with a 10-digit code (`PRANA_ADMIN_CODE`, session-based prototype), lists all/pending hospitals, and approves or rejects hospital verification. |

**Core principle:** no doctor or hospital can read a patient's records unless the patient has granted active consent. Consent expires after 24 hours and can be revoked at any time by the patient. Every record and consent access event is written to an append-only audit log.

---

<details>
<summary><b>Quick capability map</b> (click to expand)</summary>

| Capability | Patient | Doctor | Hospital | Admin |
|------------|---------|--------|----------|-------|
| Register / log in | ✅ | ✅ | ✅ | ✅ (code) |
| View own records | ✅ | — | — | — |
| Grant / revoke consent | ✅ | — | — | — |
| Generate consent QR | ✅ | — | — | — |
| Request patient consent | — | ✅ (QR / `patient_id`) | — | — |
| Create / edit records | — | ✅ (own records, active consent) | — | — |
| Upload report images (Cloudinary) | — | ✅ (JPG/PNG, ≤5 MB each, max 6) | — | — |
| Export visit PDF | — | ✅ | — | — |
| Emergency summary (view/update) | ✅ (own) | ✅ (consent-gated) | ✅ (consent-gated) | — |
| Nearby hospitals (GeoJSON) | ✅ | ✅ | ✅ | ✅ |
| Hospital verification (approve/reject) | — | — | — | ✅ |
| Doctor affiliation (approve/reject/revoke) | — | — | ✅ | — |
| View audit logs | ✅ (scoped) | ✅ (scoped) | ✅ (scoped) | ✅ (all) |

</details>

---

## Key Features

### 🩺 Patient

- **Identity:** backend-generated 10-digit `patientId` (login by `patientId` or Aadhaar).
- **Records timeline:** read-only chronological medical history with doctor and hospital attribution on every entry.
- **Consent QR:** generate a QR code encoding a consent payload; a verified doctor scanning it can request immediate 24-hour consent.
- **Consent manager:** accept/reject incoming doctor consent requests; view active 24-hour consents with remaining time and an End/Revoke button; see access history (which doctors viewed records) and visit entries per doctor.
- **Emergency summary:** view and update blood group, allergies, chronic conditions, and emergency contact (audit-logged).
- **Nearby hospitals:** geolocation-based lookup of PRANA-verified hospitals sorted by distance (GeoJSON `2dsphere`, default 50 km radius).
- **Account settings:** update profile fields and change password.

### 👨⚕️ Doctor

- **Identity:** backend-generated 8-digit `docId` (login by `docId` or Aadhaar); `verificationStatus` (`pending`/`verified`/`rejected`) and nullable single-hospital `hospitalId`.
- **Hospital application:** search PRANA-verified hospitals and submit a verification request (sets `hospitalId` + `verificationStatus = 'pending'`).
- **New patient workspace:** two entry modes — **Scan QR** (camera scanner via `html5-qrcode` or QR payload input) and **Enter `patient_id`** (sends a consent request). Once consent is active, the view switches to: (1) past records with doctor/hospital attribution, and (2) current visit entry (diagnosis, problems, structured medications, tests performed, report summary, report uploads) with draft save and automatic partial recovery.
- **Previous patients:** three consent states — active (<24 h): view past records and re-edit own entries/resume drafts; expired (>24 h): "Consent expired", view own prior entries only; not given: "Consent not given".
- **PDF export:** client-side visit summary / prescription PDF print via `visitPdf.js`.
- **Account settings:** update profile and password.

### 🏥 Hospital / Admin

- **Hospital:** backend-generated 6-digit `hospitalId`; CEA registration number; location (address/city/state/pincode + GeoJSON `Point` coordinates for nearby search); contact phone/email; `verificationStatus` gates onboarding.
- **Hospital portal:** doctor affiliation requests (pending list, approve/reject), verified doctors list, revoke/remove doctors, and patient consents scoped to the hospital's `hospitalId`.
- **Admin portal:** session-based login via 10-digit `PRANA_ADMIN_CODE`; list all hospitals, list pending hospitals, hospital detail view with doctor count, approve/reject hospital verification.

---

## Tech Stack

Verified from the `package.json` files in `backend/` and `frontend/`.

**Backend** (`backend/`, port 4000, ESM)

| Layer | Technology |
|-------|------------|
| Runtime | Node.js (ESM, `"type": "module"`) |
| Framework | Express.js 4.x |
| Database / ODM | MongoDB + Mongoose 8.x |
| Validation | Zod 3.x |
| Password hashing | bcryptjs (12 salt rounds) |
| Sessions | `express-session` (httpOnly `connect.sid` cookie) |
| CORS / cookies | `cors` (`credentials: true`), `cookie-parser` |
| File uploads | `multer` (memory storage; JPG/PNG only; ≤5 MB each; max 6 files) |
| Image storage | Cloudinary 2.x (`upload_stream`, folder `prana/records/<patientId>`) |
| Env | `dotenv` |
| Tests | Node built-in `--test` runner (no external test framework) |

**Frontend** (`frontend/`, port 5173)

| Layer | Technology |
|-------|------------|
| Build tool | Vite 5 |
| UI library | React 18 |
| Styling | Tailwind CSS 3 |
| Routing | react-router-dom 6 |
| Icons | lucide-react |
| QR generation | `qrcode` |
| Camera QR scanning | `html5-qrcode` |

---

## Project Structure

```
PRANA/                            # workspace root (this README)
├── README.md
├── backend/                      # Node ESM + Express + Mongoose + Zod (port 4000)
│   ├── .env                      # gitignored; real secrets live here only
│   ├── .env.example              # env variable template (placeholders)
│   ├── package.json
│   ├── package-lock.json
│   └── src/
│       ├── server.js             # app setup: CORS, express-session, mongoose, route mounting
│       ├── controllers/
│       │   └── authController.js # registration, login, logout, me, profile, password
│       ├── middleware/
│       │   └── role.js           # roleGuard (401/403 RBAC)
│       ├── models/
│       │   ├── Patient.js
│       │   ├── Doctor.js
│       │   ├── Hospital.js
│       │   ├── MedicalRecord.js
│       │   ├── AccessConsent.js
│       │   └── AccessAuditLog.js
│       ├── routes/
│       │   ├── auth.js           # /api/auth (register, login, me, profile, password)
│       │   ├── hospital.js       # /api/hospitals (list, pending, verified, nearby, verify)
│       │   ├── doctor.js         # /api/doctors (requests, verify, list, revoke, request-verification)
│       │   ├── records.js        # /api/records (uploads, CRUD, consent-gated)
│       │   ├── consents.js       # /api/consents (grant, request, approve, revoke)
│       │   ├── audit.js          # /api/audit (read-only append-only logs)
│       │   └── patients.js       # /api/patients/:patientId/emergency-summary
│       ├── validations/
│       │   └── auth.js           # Zod register/login schemas
│       ├── utils/
│       │   ├── idGen.js          # 10/8/6-digit ID generators
│       │   └── password.js       # bcrypt hash/compare
│       └── seed/
│           └── seed.js           # seeder: 3 patients, 5 doctors, 5 hospitals + sample Stage 3 data
│   └── test/                     # pure-logic unit tests (no live MongoDB required)
│       ├── auth-routes.test.js
│       ├── idGen.test.js
│       ├── password.test.js
│       ├── stage3-consents.test.js
│       ├── stage3-records.test.js
│       └── validations.test.js
└── frontend/                     # Vite + React + Tailwind CSS (port 5173)
    ├── .env                      # gitignored
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── package-lock.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx               # route mounting + role guards
        ├── index.css
        ├── api.js                # typed fetch client (credentials: 'include')
        ├── App.jsx               # route mounting + role guards
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── ErrorBoundary.jsx
        │   ├── Layout.jsx        # top bar, role-scoped portal label, sign-out
        │   ├── ProtectedRoute.jsx# role-based route guard
        │   ├── PasswordInput.jsx # show/hide password on every password field
        │   ├── QrCameraScanner.jsx
        │   ├── EmergencySummaryCard.jsx
        │   └── MedicationList.jsx
        ├── context/
        │   └── AuthContext.jsx   # auth state, normalizeUser, routeForRole, displayNameForUser
        ├── pages/
        │   ├── Landing.jsx
        │   ├── Login.jsx
        │   ├── HospitalLogin.jsx
        │   ├── AdminLogin.jsx
        │   ├── RegisterPatient.jsx
        │   ├── RegisterDoctor.jsx
        │   ├── RegisterHospital.jsx
        │   ├── DashboardPatient.jsx
        │   ├── DashboardDoctor.jsx
        │   ├── DashboardHospital.jsx
        │   ├── DashboardAdmin.jsx
        │   ├── AdminHospitals.jsx
        │   ├── AdminHospitalDetail.jsx
        │   ├── HospitalDoctorRequests.jsx
        │   ├── HospitalDoctorsList.jsx
        │   ├── DoctorHospitalSearch.jsx
        │   ├── NearbyHospitals.jsx
        │   ├── PatientRecords.jsx
        │   ├── PatientQRGenerator.jsx
        │   ├── PatientConsentManager.jsx
        │   ├── DoctorNewPatient.jsx
        │   ├── DoctorPreviousPatients.jsx
        │   └── AccountSettings.jsx
        └── utils/
            ├── imageUpload.js    # client-side JPEG compression (maxSide 1600, quality 0.78)
            └── visitPdf.js       # printable visit-summary PDF
```

---

## Getting Started — Local Setup

### Prerequisites

- **Node.js** LTS (ESM-supported)
- **MongoDB** — local (`mongodb://localhost:27017/prana`) or Atlas URI (required for backend runtime and seeding; not required for the pure-logic test suite)
- **npm**

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# edit backend/.env and fill in the placeholder values (see below)
npm run dev          # http://localhost:4000  (uses `node --watch`)
```

Health check: `GET http://localhost:4000/health` → `{ ok: true, service: 'prana-backend' }`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_BASE_URL=http://localhost:4000
npm run dev            # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:4000` with cookies, and the API client sends `credentials: 'include'` on every request so session cookies work cross-origin.

### 3. Seed the database (requires MongoDB)

```bash
cd backend
npm run seed
```

This is idempotent (clears and re-seeds collections). All seeded accounts use the test password `password@123` — see [Seeded Credentials](#seeded-credentials).

### 4. Open the app

Visit `http://localhost:5173`. Log in with any seeded account to access its role-scoped dashboard.

---

### Environment variables (placeholders only)

Do **not** copy real secrets from `.env` into documentation. The values below are templates — replace `<...>` placeholders with your own values.

**`backend/.env`**

```env
PORT=4000
MONGODB_URI=mongodb://localhost:27017/prana      # or your MongoDB Atlas URI
CORS_ORIGINS=http://localhost:5173
SESSION_SECRET=change-me-in-production           # long random string in production
PRANA_ADMIN_CODE=1234567890                      # 10-digit admin login code (prototype)
CLOUDINARY_CLOUD_NAME=<your_cloud_name>
CLOUDINARY_API_KEY=<your_api_key>
CLOUDINARY_API_SECRET=<your_api_secret>
```

Cloudinary is required for report image uploads (`POST /api/records/uploads`). Without these vars, uploads return a 500.

**`frontend/.env`**

```env
VITE_API_BASE_URL=http://localhost:4000
```

### Available scripts

**Backend** (`backend/package.json`)

| Script | Command | Purpose |
|--------|---------|---------|
| `dev` | `node --watch src/server.js` | Run dev server on port 4000 |
| `start` | `node src/server.js` | Run production server |
| `seed` | `node src/seed/seed.js` | Seed MongoDB (idempotent; requires MongoDB) |
| `test` | `node --test --test-concurrency=1 --test-timeout=20000 "test/*.test.js"` | Run pure-logic unit tests |

**Frontend** (`frontend/package.json`)

| Script | Command | Purpose |
|--------|---------|---------|
| `dev` | `vite` | Dev server on port 5173 |
| `build` | `vite build` | Production build |
| `preview` | `vite preview` | Preview production build |

---

## API Endpoints Overview

Base URL: `http://localhost:4000`. All state-changing endpoints require an authenticated session (`connect.sid` cookie; frontend sends `credentials: 'include'`). `roleGuard` returns **401** when unauthenticated and **403** when the role is not allowed.

### Auth — `/api/auth`

| Endpoint | Method | Allowed roles | Notes |
|----------|--------|---------------|-------|
| `/register/patient` | POST | Public | `name, email, phone, aadhaar, password` → generates 10-digit `patientId` |
| `/register/doctor` | POST | Public | `name, phone, email, aadhaar, studyBackground, specialization, password, hospitalId?(nullable)` → generates 8-digit `docId` |
| `/register/hospital` | POST | Public | `hospitalName, ceaRegistrationNumber, password, location.*, contact.*` → generates 6-digit `hospitalId` |
| `/login/patient` | POST | Public | `identifier` (`patientId` or Aadhaar), `password` |
| `/login/doctor` | POST | Public | `identifier` (`docId` or Aadhaar), `password` |
| `/login/hospital` | POST | Public | `hospitalId`, `password` |
| `/login/admin` | POST | Public | `code` (10-digit, from `PRANA_ADMIN_CODE`); session-based prototype, no admin model |
| `/logout` | POST | Any authenticated | Destroys session, clears `connect.sid` cookie |
| `/me` | GET | Any authenticated | Returns session `user` (never `passwordHash` or `aadhaar`); 401 if not authenticated |
| `/profile` | PATCH | patient, doctor, hospital | Update profile fields |
| `/password` | PATCH | patient, doctor, hospital | Change password (current + new, ≥6 chars) |

### Hospitals — `/api/hospitals`

| Endpoint | Method | Allowed roles | Notes |
|----------|--------|---------------|-------|
| `/` | GET | admin | List all hospitals (any verification status) |
| `/pending` | GET | admin | List hospitals with `verificationStatus = 'pending'` |
| `/verified` | GET | doctor, admin | List PRANA-verified hospitals (for doctor applications) |
| `/nearby` | GET | patient, doctor, hospital, admin | Query `lat`, `lon`, optional `radiusKm` (km); GeoJSON `2dsphere` nearest-first, default 50 km |
| `/:hospitalId` | GET | admin | Hospital detail + doctor count |
| `/:hospitalId/verify` | PATCH | admin | Body `{ verificationStatus: 'verified' \| 'rejected' }` |

> Route-order note: `GET /verified` and `GET /nearby` are mounted before `GET /:hospitalId` to prevent Express route shadowing.

### Doctors — `/api/doctors`

| Endpoint | Method | Allowed roles | Notes |
|----------|--------|---------------|-------|
| `/requests` | GET | hospital | Pending doctor verification requests for this hospital |
| `/:docId/verify` | PATCH | hospital | Body `{ verificationStatus }`; approved → `hospitalId` set, rejected → cleared to `null` |
| `/list` | GET | hospital | Verified doctors affiliated with this hospital |
| `/:docId/revoke` | DELETE | hospital | Revoke membership (`hospitalId = null`, `verificationStatus = 'pending'`) |
| `/request-verification` | POST | doctor | Body `{ hospitalId }`; applies to a verified hospital |

### Medical Records — `/api/records`

| Endpoint | Method | Allowed roles | Notes |
|----------|--------|---------------|-------|
| `/uploads` | POST | doctor | `multipart/form-data`; up to 6 JPG/PNG files (≤5 MB each) + `patientId`; stored via Cloudinary; active consent required |
| `/` | GET | patient, doctor, hospital | Patient: own records. Doctor/hospital: records where active consent exists. Audit-logged (`record:read`). |
| `/:id` | GET | patient, doctor, hospital | Single record; requires active consent. Audit-logged (`record:view`). |
| `/` | POST | doctor | Verified + affiliated doctor; active consent required; fields: `diagnosis, problems, medicationList, medications, testsPerformed, reportSummary, reportUploads, isDraft` |
| `/:id` | PATCH | doctor | Record creator only; active consent required; partial updates supported (draft save) |

### Consents — `/api/consents`

| Endpoint | Method | Allowed roles | Notes |
|----------|--------|---------------|-------|
| `/` | GET | patient, doctor, hospital | Role-scoped list (patient: where `patientId` matches; doctor/hospital: where their ID matches) |
| `/` | POST | patient, doctor | Patient: grant access to doctor/hospital (`granteeType, granteeId, method`). Doctor: request consent from patient (`patientId, method`) → status `pending`. |
| `/:id/approve` | PATCH | patient | Approve a pending consent; `expiresAt = now + 24 h` |
| `/:id/revoke` | PATCH | patient | Revoke an active consent |

### Emergency Summary — `/api/patients`

| Endpoint | Method | Allowed roles | Notes |
|----------|--------|---------------|-------|
| `/:patientId/emergency-summary` | GET | patient, doctor, hospital | Consent-gated; returns `bloodGroup, allergies, chronicConditions, emergencyContact` |
| `/:patientId/emergency-summary` | PUT | patient | Update own summary only |

### Audit Logs — `/api/audit`

| Endpoint | Method | Allowed roles | Notes |
|----------|--------|---------------|-------|
| `/` | GET | patient, doctor, hospital, admin | Read-only append-only trail (`record:create/view/edit`, `consent:grant/request/approve/revoke`, `emergency:read/update`); scoped per role, admin sees all; limited to 100 entries |

---

## Frontend Routes

Mounted in `frontend/src/App.jsx`. Every dashboard route is wrapped in `ProtectedRoute` with an exact single-role allowlist; mismatched roles redirect to the user's own dashboard; unauthenticated users go to `/login`; `/nearby-hospitals` allows any authenticated role.

| Route | Access | Description |
|-------|--------|-------------|
| `/` | Public | Landing page with portal overview |
| `/login` | Public | Patient/doctor toggle login |
| `/register/patient` \| `/register/doctor` \| `/register/hospital` | Public | Role-specific registration |
| `/hospital/login` \| `/admin/login` | Public | Hospital login / admin code login |
| `/nearby-hospitals` | Any authenticated | GeoJSON nearby hospital discovery with geolocation |
| `/dashboard/patient` | patient | Patient portal (ID, email, role, nearby link) |
| `/dashboard/patient/records` | patient | Read-only records & prescriptions timeline |
| `/dashboard/patient/qr-generator` | patient | Consent QR generator |
| `/dashboard/patient/consents` | patient | Grant/revoke doctor/hospital access |
| `/dashboard/doctor` | doctor | Doctor portal (ID, verification, hospital membership) |
| `/dashboard/doctor/new-patient` | doctor | Consent via QR / `patient_id`; create/view clinical records |
| `/dashboard/doctor/previous-patients` | doctor | Consent states: active / expired / not given |
| `/dashboard/hospital` | hospital | Portal: verification status, doctor management |
| `/dashboard/hospital/requests` | hospital | Pending doctor requests (approve/reject) |
| `/dashboard/hospital/doctors` | hospital | Verified doctors list (revoke/remove) |
| `/dashboard/doctor/hospitals` | doctor | Search verified hospitals, submit verification request |
| `/dashboard/admin` | admin | Admin portal (hospital verification management) |
| `/admin/hospitals` | admin | List all hospitals, approve/reject pending |
| `/admin/hospitals/:hospitalId` | admin | Hospital detail view |
| `/account/settings` | patient, doctor, hospital | Profile + password settings |

UI notes: show/hide password toggle on every password field; accessible labels/`aria-*` attributes; mobile-first responsive layout; `ErrorBoundary` wraps every dashboard route; no forgot-password flow (out of scope).

---

## Security & Privacy Notes

Only mechanisms actually implemented in the codebase are listed here.

- **Session auth:** `express-session` with httpOnly `connect.sid` cookie (`sameSite: 'lax'`, `secure: false` in dev, 24 h maxAge). Frontend sends `credentials: 'include'`; CORS is `credentials: true` for `http://localhost:5173`.
- **Role-based access control:** `roleGuard(...roles)` reads `req.session.user`; returns **401** when no session user/role, **403** when the role isn't allowed. All data routes are guarded; auth routes are public.
- **Consent-gated record access:** doctors/hospitals can read or create records only when an active consent exists (`status === 'approved'`, `revokedAt === null`, `expiresAt` in the future, set to now + 24 h on approval). Patients approve or revoke consents at any time. Record edits are restricted to the record's creator doctor.
- **Identity segregation:** `patientId` (10-digit), `docId` (8-digit), `hospitalId` (6-digit) are backend-generated, unique-indexed, and never derived from Aadhaar. Login for patients/doctors accepts `identifier` (ID or Aadhaar).
- **Audit logs:** `AccessAuditLog` records `record:create/view/edit`, `consent:grant/request/approve/revoke`, and `emergency:read/update` events with actor, target, method (`qr`/`patient_id`), and timestamp. Mongoose pre-hooks block `findOneAndUpdate` and `findOneAndDelete` to keep the trail append-only.
- **Upload validation:** `multer` memory storage allows only `image/jpeg` / `image/png` (mimetype + `.jpg/.png` extension check), max 5 MB per file, max 6 files per request. Files are streamed to Cloudinary (`resource_type: image`, format `jpg`). Frontend pre-compresses images client-side (`imageUpload.js`: canvas resize to `maxSide 1600`, JPEG quality `0.78`).
- **Passwords:** hashed with bcryptjs (12 salt rounds); never stored or logged in plaintext.
- **Response sanitization:** `toPublicJSON()` on Patient/Doctor deletes `passwordHash` and `aadhaar`; Hospital deletes `passwordHash`. Session users never include `passwordHash` or `aadhaar`.
- **Admin:** session-based via `PRANA_ADMIN_CODE`; no admin model exists in this prototype.

**Prototype limitations (documented in code, not bugs):**

- Aadhaar is stored as plaintext with unique indexes — code carries explicit TODOs to hash/encrypt it, never log it, and never return it.
- Admin is session-based (`PRANA_ADMIN_CODE`); there is no admin model.
- A doctor belongs to at most one hospital (`hospitalId` string reference).
- No live MongoDB was available in this environment, so DB-dependent test cases cannot run (see [Verification status](#verification-status)).
- No forgot-password / password-reset flow.

---

## Seeded Credentials

`npm run seed` (requires MongoDB) seeds 3 patients, 5 doctors (mixed `verificationStatus`), and 5 hospitals (3 verified, including Apollo Hyderabad near coordinates `[78.4867, 17.3850]`; 2 pending). Sample Stage 3 data: Dr. Anita Rao affiliated with City General Hospital, plus a medical record, consent, and audit-log entry for patient Ramesh Sharma.

**Every seeded/test account uses the password `password@123`** — test/prototype credentials only, printed by the seeder on completion.

---

## Verification Status

| Check | Result |
|-------|--------|
| Backend unit tests | 54 total · **53 pass, 1 fails** (`GET /api/auth/me` requires live MongoDB, which was unavailable in this environment → 500 instead of 200). All pure-logic cases (ID generation, password hashing, Zod schemas, `roleGuard`, `sessionUser`, consent/record/audit RBAC, consent expiry, QR vs ID flow) pass. |
| Frontend build | `npm run build` completes with **zero errors** (chunk-size warnings only) |

---

## Assumptions & Scope

- **Out of scope / not implemented:** appointments (no `Appointment` model or route exists), forgot-password, multi-hospital doctor membership, Aadhaar encryption (production TODO).
- **Not a production system:** session cookie `secure: false`, Aadhaar plaintext, admin-by-code, and seeded test passwords are prototype conventions. Replace with proper secrets, HTTPS, and encrypted identifiers before any real-world use.

---

<p align="center">
  Built with 🫀 for consent-first health records · PRANA prototype
</p>
