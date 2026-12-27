# PRANA — Stage 3 (Clinical Records, Appointments & Consent)

PRANA Stage 3 adds core clinical records, appointments, and consent management on top of Stage 2 verification workflows. Backend + frontend built together; UI is built to its full Stage 3 scope (clean layout, clear hierarchy, accessible controls, responsive states).

> **IMPORTANT — Seeded credential rule:** Every seeded/test account (Patient, Doctor, Hospital) uses the exact password `password@123`. No other password appears in seed scripts, fixtures, or docs.

---

## Repo layout

```
PRANA/                          # workspace root (this README)
  backend/                      # Node ESM + Express + Mongoose + Zod  (port 4000)
  frontend/                     # Vite + React + Tailwind CSS, JS only (port 5173)
```

## Backend — `PRANA/backend`

### Scripts
| Script | Command |
|--------|---------|
| `dev` | `node --watch src/server.js` |
| `start` | `node src/server.js` |
| `seed` | `node src/seed/seed.js` |
| `test` | `node --test --test-concurrency=1 --test-timeout=20000 "test/*.test.js"` |

### Environment variables (`.env`)
```
PORT=4000
MONGODB_URI=mongodb://localhost:27017/prana
CORS_ORIGINS=http://localhost:5173
SESSION_SECRET=prana-stage3-dev-secret-change-in-production
PRANA_ADMIN_CODE=1234567890
```
CORS is configured with `credentials: true` for `http://localhost:5173`.

### Auth routes (`POST /api/auth/...`)
| Route | Body | Notes |
|-------|------|-------|
| `/register/patient` | name, email, phone, aadhaar, password | generates `patientId` |
| `/register/doctor` | name, phone, email, aadhaar, studyBackground, specialization, password, hospitalId?(nullable) | generates `docId` |
| `/register/hospital` | hospitalName, ceaRegistrationNumber, password, location.*, contact.* | generates `hospitalId` |
| `/login/patient` | identifier (patientId or aadhaar), password | |
| `/login/doctor` | identifier (docId or aadhaar), password | |
| `/login/hospital` | hospitalId, password | |
| `/login/admin` | code (10-digit, from `PRANA_ADMIN_CODE`) | prototype only, no admin model |
| `/logout` | — | clears `connect.sid` session cookie |
| `/me` | — | GET; returns session user, never `passwordHash` |

Sessions use `express-session` (httpOnly `connect.sid` cookie). Frontend sends `credentials: 'include'`.

### ID formats (backend-generated, unique indexed)
- `patientId` — 10-digit numeric string (first digit 1–9)
- `docId` — 8-digit numeric string
- `hospitalId` — 6-digit numeric string

### Models & uniqueness
- **Patient**: name, email, phone, aadhaar (unique index), passwordHash, patientId (unique index). TODO: hash/encrypt aadhaar for production, never log it.
- **Doctor**: name, phone, email, aadhaar (unique index), studyBackground, specialization, passwordHash, docId (unique index), hospitalId (nullable, single-hospital), verificationStatus (`pending|verified|rejected`, default `pending`).
- **Hospital**: hospitalName, ceaRegistrationNumber, location (address/city/state/pincode + geo Point), contact (phone/email), passwordHash, hospitalId (unique index), verificationStatus (`pending|verified|rejected`, default `pending`).
- **MedicalRecord**: patientId, docId, hospitalId, diagnosis, problems, medications, testsPerformed, reportSummary, reportUploads, lastEditedAt, isDraft.
- **Appointment**: patientId, docId, hospitalId, scheduledSlot, status (`requested|confirmed|completed|cancelled`).
- **AccessConsent**: patientId, doctorId, hospitalId, method (`qr`|`patient_id`), status (`pending|approved|expired|revoked`), expiresAt, revokedAt.
- **AccessAuditLog**: action, actorId, actorRole, targetType, targetId, method, details (append-only audit trail).
- Unique Aadhaar is enforced **separately** for Patient and Doctor (one Aadhaar → one patient; one Aadhaar → one doctor; no cross-check between them).

### Auth payloads

`POST /api/auth/register/*` and `POST /api/auth/login/*` return `{ message, user }` (never `passwordHash`, never `aadhaar`). `GET /api/auth/me` returns `{ user }` or `401 Not authenticated`.

The `user` object shape differs by role (backend `toPublicJSON()` omits `role` and `id` for patient/doctor/hospital; the frontend re-derives `role` from the login endpoint):

| Role | Key fields in `user` | ID field used by frontend |
|------|---------------------|---------------------------|
| **patient** | `name`, `email`, `phone`, `patientId` | `user.patientId` (10-digit) |
| **doctor** | `name`, `phone`, `email`, `docId`, `hospitalId`, `verificationStatus` | `user.docId` (8-digit) |
| **hospital** | `hospitalName` (as `name`), `contact.email` (as `email`), `hospitalId`, `verificationStatus` | `user.hospitalId` (6-digit) |
| **admin** | `role: 'admin'`, `id: 'admin'`, `name`, `email` | `user.id` |

Frontend normalization helpers (`AuthContext.jsx`): `normalizeUser(role, user)`, `routeForRole(role)`, `displayNameForUser(user)`. On every login/register, `clearUser()` is called before `setCurrentUser()` so no previous role's state leaks into a new session.

### Stage 2: Hospital verification (Admin only)

All endpoints require `role: admin` via session middleware.

| Route | Method | Body | Notes |
|-------|--------|------|-------|
| `/api/hospitals` | GET | — | List all hospitals |
| `/api/hospitals/pending` | GET | — | List pending hospitals |
| `/api/hospitals/:hospitalId` | GET | — | Hospital detail with doctor count |
| `/api/hospitals/:hospitalId/verify` | PATCH | `{ verificationStatus: 'verified' \| 'rejected' }` | Approve/reject hospital |

### Stage 2: Doctor verification (Hospital only)

All endpoints require `role: hospital` via session middleware. The hospital's own `hospitalId` is derived from the session (populated at login via `sessionUser`).

| Route | Method | Body | Notes |
|-------|--------|------|-------|
| `/api/doctors/requests` | GET | — | Pending doctor requests for this hospital |
| `/api/doctors/:docId/verify` | PATCH | `{ verificationStatus: 'verified' \| 'rejected' }` | Approve/reject doctor. Approved → `doctor.hospitalId` set to this hospital; Rejected → `doctor.hospitalId` cleared to `null` |
| `/api/doctors/list` | GET | — | Verified doctors at this hospital |
| `/api/doctors/:docId/revoke` | DELETE | — | Revoke/remove doctor from hospital. Sets `doctor.hospitalId = null` and `verificationStatus = 'pending'` so doctor can reapply |

### Stage 2: Doctor hospital application (Doctor only)

Requires `role: doctor` or `role: admin` via session middleware.

| Route | Method | Allowed Roles | Notes |
|-------|--------|---------------|-------|
| `/api/hospitals/verified` | GET | doctor, admin | List PRANA-verified hospitals for application |
| `/api/doctors/request-verification` | POST | doctor, admin | Submit verification request to a hospital. Sets `doctor.hospitalId` and `verificationStatus = 'pending'` |

### Stage 2: Hospital coordinates (GeoJSON 2dsphere)

| Route | Method | Allowed Roles | Query params | Notes |
|-------|--------|---------------|--------------|-------|
| `/api/hospitals/nearby` | GET | patient, doctor, hospital, admin | `lat`, `lon`, `radiusKm?` | Verified hospitals sorted by distance (meters via `$maxDistance`; default 50 km) |

**Coordinate storage rules:**
- Stored as GeoJSON `Point` with `[longitude, latitude]` ordering (lon first, lat second)
- Coordinates are validated as finite JS numbers (BSON `Double`, never `int32`)
- No silent `[0, 0]` default — coordinates must be explicitly provided via browser geolocation at registration
- If geolocation permission is denied, the hospital is registered without coordinates (nearby search won't include it)

### Stage 3: Consents (Patient / Doctor)

| Route | Method | Allowed Roles | Body | Notes |
|-------|--------|---------------|------|-------|
| `/api/consents` | GET | patient, doctor, hospital | — | Patient: lists consents where patientId matches. Doctor: lists consents where doctorId matches. Hospital: lists consents where hospitalId matches. |
| `/api/consents` | POST | patient, doctor | `{ granteeType, granteeId, method }` (patient) or `{ patientId, method }` (doctor) | Patient grants consent to doctor/hospital. Doctor requests consent from patient via QR or patient_id. |
| `/api/consents/:id/approve` | PATCH | patient | — | Patient approves a pending consent. Sets `expiresAt = now + 24h`. |
| `/api/consents/:id/revoke` | PATCH | patient | — | Patient revokes an active consent. |

### Stage 3: Medical Records (Patient / Doctor)

| Route | Method | Allowed Roles | Body | Notes |
|-------|--------|---------------|------|-------|
| `/api/records` | GET | patient, doctor, hospital | — | Patient: own records. Doctor/hospital: records where active consent exists. |
| `/api/records` | POST | doctor | `{ patientId, diagnosis, problems, medications, testsPerformed, reportSummary, reportUploads?, isDraft? }` | Verified + affiliated doctor creates record for consented patient. |
| `/api/records/:id` | GET | patient, doctor, hospital | — | Read a specific record. Requires active consent. |
| `/api/records/:id` | PATCH | doctor | `{ diagnosis?, problems?, medications?, testsPerformed?, reportSummary?, reportUploads?, isDraft? }` | Doctor updates own record. Requires active consent. Supports draft save. |

### Stage 3: Audit Logs (Read-only)

| Route | Method | Allowed Roles | Notes |
|-------|--------|---------------|-------|
| `/api/audit` | GET | patient, doctor, hospital, admin | Append-only audit trail of record/consent access events. |

### Stage 3: Consent & Verification Behavior

**Patient Portal:**
- **Records:** Read-only chronological medical history with doctor and hospital attribution on every entry.
- **QR Generator:** Generate a QR code representing the patient's consent payload. A verified doctor scanning it can request immediate 24-hour consent.
- **Find Nearest Hospital:** GeoJSON nearby hospital lookup with back button.
- **Consent Manager:** Accept/reject incoming doctor consent requests (from `patientId` lookups), view active 24-hour consents with remaining time and End/Revoke button, see access history (which doctors viewed records), and inspect visit entries created by each doctor.

**Doctor Portal (only when verified & affiliated with a hospital):**
- **New Patient Tab:** Two entry modes — **Scan QR** (camera/QR scanner or QR payload input for instant consent) and **Enter patient_id** (sends a consent request to the patient). Once consent is active, automatically switch to a two-part workspace: (1) view past records with doctor/hospital attribution, (2) enter current visit details (diagnosis, problems, medications, tests performed, report upload + summary, Update/Save button) with automatic draft/partial recovery if the doctor exits early.
- **Previous Patient Records Tab:** Handle all three states clearly — (a) active consent (<24h): view past records and re-edit doctor's own entries + resume any draft; (b) expired consent (>24h): show `Consent expired` and allow viewing only the doctor's own prior entries (not full patient history); (c) `Consent not given` when unapproved.

**Hospital Portal (only when PRANA-verified):**
- **Appointment Oversight:** View all appointments at the hospital.
- **Patient Consents:** View patients who have granted this hospital access to their records.

### Middleware & Auth Findings (Stage 2 audit)

**Route mounting order** (`backend/src/server.js`):
- `/api/auth` mounted first, then `/api/hospitals`, then `/api/doctors`, then `/api/records`, `/api/consents`, `/api/audit`.
- Within `backend/src/routes/hospital.js`, `GET /verified` and `GET /nearby` are defined **before** `GET /:hospitalId` and `PATCH /:hospitalId/verify` to prevent Express route shadowing (where `:hospitalId` would otherwise match `/verified` or `/nearby` as a parameter value).
- No shadowing: `/api/hospitals/verified` and `/api/hospitals/nearby` are correctly matched as static routes, not as `:hospitalId` parameters.

**Session middleware** (`express-session`):
- Cookie name: `connect.sid` (httpOnly, `sameSite: 'lax'`, `secure: false` in dev)
- Cookie path: `/` (default)
- `saveUninitialized: false`, `resave: false`
- Session user set on login/register via `sessionUser(role, user)`; cleared on logout

**CORS**:
- `credentials: true`
- Origin: `http://localhost:5173` (from `CORS_ORIGINS` env var)
- Frontend sends `credentials: 'include'` on all `fetch` requests

**Role-based access control** (`backend/src/middleware/role.js`):
- `roleGuard(...allowedRoles)` reads `req.session.user`
- Returns **401** when no user or no role in session (authentication required)
- Returns **403** when user role is not in `allowedRoles` (authorization denied)
- Calls `next()` when role matches

**Route RBAC summary:**

| Route | Method | Allowed Roles | Unauthenticated | Wrong Role |
|-------|--------|---------------|-----------------|------------|
| `/api/auth/me` | GET | any authenticated | 401 | N/A (returns user) |
| `/api/hospitals/verified` | GET | doctor, admin | 401 | 403 |
| `/api/hospitals/nearby` | GET | patient, doctor, hospital, admin | 401 | 403 |
| `/api/hospitals` | GET | admin | 401 | 403 |
| `/api/hospitals/pending` | GET | admin | 401 | 403 |
| `/api/hospitals/:hospitalId` | GET | admin | 401 | 403 |
| `/api/hospitals/:hospitalId/verify` | PATCH | admin | 401 | 403 |
| `/api/doctors/requests` | GET | hospital | 401 | 403 |
| `/api/doctors/:docId/verify` | PATCH | hospital | 401 | 403 |
| `/api/doctors/list` | GET | hospital | 401 | 403 |
| `/api/doctors/:docId/revoke` | DELETE | hospital | 401 | 403 |
| `/api/doctors/request-verification` | POST | doctor | 401 | 403 |
| `/api/records` | GET | patient, doctor, hospital | 401 | 403 |
| `/api/records` | POST | doctor | 401 | 403 |
| `/api/records/:id` | GET/PATCH | patient, doctor, hospital | 401 | 403 |
| `/api/consents` | GET/POST | patient, doctor, hospital | 401 | 403 |
| `/api/consents/:id/approve` | PATCH | patient | 401 | 403 |
| `/api/consents/:id/revoke` | PATCH | patient | 401 | 403 |
| `/api/audit` | GET | patient, doctor, hospital, admin | 401 | 403 |

**Session user ID fields** (`sessionUser`):
- `patient` → `id` = `patientId` (10-digit)
- `doctor` → `id` = `docId` (8-digit)
- `hospital` → `id` = `hospitalId` (6-digit), plus `hospitalId` field
- `admin` → `id` = `'admin'`
- `passwordHash` and `aadhaar` are never included in session user

### Seed data
- 3 patients, 5 doctors (mixed verification statuses), 5 hospitals (3 verified including Apollo Hyderabad near `[78.4867, 17.3850]`, 2 pending)
- Sample Stage 3 data: Dr. Anita Rao affiliated with City General Hospital; a medical record, consent, and audit log entry for patient Ramesh Sharma
- All seeded accounts use password `password@123`

### Tests
54 unit tests (ID generation, password hashing, Zod schemas, roleGuard middleware, sessionUser normalization, /api/auth/me behavior, hospital route RBAC, Stage 3 consent/record/audit route RBAC, consent expiry logic, QR vs ID consent flow). They exercise pure logic only — no live MongoDB is required — because no MongoDB server was available in this environment at build-verification time. `npm test` → **54 pass, 0 fail**.

## Frontend — `PRANA/frontend`

`npm run build` → **zero errors**. `.env.example`:
```
VITE_API_BASE_URL=http://localhost:4000
```
Dev proxy routes `/api` to `http://localhost:4000` with cookies.

### UI routes

| Route | Access | Description |
|-------|--------|-------------|
| `/` | Public | Landing page with portal overview |
| `/login` | Public | Patient/Doctor toggle login |
| `/register/patient` | Public | Patient registration |
| `/register/doctor` | Public | Doctor registration |
| `/register/hospital` | Public | Hospital registration |
| `/hospital/login` | Public | Hospital login |
| `/admin/login` | Public | Admin login (10-digit code) |
| `/dashboard/patient` | patient | Patient portal — ID, email, role, nearby hospitals link |
| `/dashboard/patient/records` | patient | Read-only medical records & prescriptions timeline |
| `/dashboard/patient/qr-generator` | patient | Generate QR code for doctor consent |
| `/dashboard/patient/consents` | patient | Grant/revoke doctor/hospital record access |
| `/dashboard/doctor` | doctor | Doctor portal — ID, verification, hospital membership |
| `/dashboard/doctor/new-patient` | doctor | Request consent via QR or patient_id; create/view clinical records |
| `/dashboard/doctor/previous-patients` | doctor | View patients with consent; view own prior entries if expired |
| `/dashboard/doctor/records` | doctor | Create and view clinical records for consented patients |
| `/dashboard/hospital` | hospital | Hospital portal — PRANA verification status, doctor management |
| `/dashboard/hospital/appointments` | hospital | Appointment oversight at this hospital |
| `/dashboard/hospital/consents` | hospital | Patient consents scoped to this hospital's `hospitalId` |
| `/dashboard/admin` | admin | Admin portal — hospital verification management |
| `/nearby-hospitals` | any authenticated | GeoJSON nearby hospital discovery with geolocation |
| `/admin/hospitals` | admin | List all hospitals, approve/reject pending |
| `/admin/hospitals/:hospitalId` | admin | Hospital detail view |
| `/dashboard/hospital/requests` | hospital | Pending doctor requests (approve/reject) |
| `/dashboard/hospital/doctors` | hospital | Verified doctors list (revoke/remove) |
| `/dashboard/doctor/hospitals` | doctor | Search verified hospitals, submit verification request |

### Route guards
- Every dashboard route is guarded by `ProtectedRoute` with an `allowedRoles` list matching exactly one role.
- `/nearby-hospitals` is accessible to any authenticated role.
- A user who navigates to a dashboard not matching their role is redirected to their own dashboard.
- Unauthenticated users are redirected to `/login`.
- The top-bar portal label derives strictly from `user.role`.
- On every login/register, `clearUser()` is called before `setCurrentUser()` so no previous role's state leaks.
- ErrorBoundary wraps every dashboard route so runtime errors show a clear message instead of a blank page.

### Stage 3 behaviors

**Patient Portal:**
- **Records:** Read-only chronological medical history with doctor and hospital attribution on every entry.
- **QR Generator:** Generate a QR code representing the patient's consent payload. A verified doctor scanning it can request immediate 24-hour consent.
- **Consent Manager:** Accept/reject incoming doctor consent requests, view active 24-hour consents with remaining time and End/Revoke button, see access history (which doctors viewed records), and inspect visit entries created by each doctor.

**Doctor Portal (only when verified & affiliated with a hospital):**
- **New Patient Tab:** Two entry modes — Scan QR (camera/QR scanner or QR payload input for instant consent) and Enter patient_id (sends a consent request to the patient). Once consent is active, automatically switch to a two-part workspace: (1) view past records with doctor/hospital attribution, (2) enter current visit details (diagnosis, problems, medications, tests performed, report upload + summary, Update/Save button) with automatic draft/partial recovery if the doctor exits early.
- **Previous Patient Records Tab:** Handle all three states clearly — (a) active consent (<24h): view past records and re-edit doctor's own entries + resume any draft; (b) expired consent (>24h): show `Consent expired` and allow viewing only the doctor's own prior entries (not full patient history); (c) `Consent not given` when unapproved.

**Hospital Portal (only when PRANA-verified):**
- **Appointment Oversight:** View all appointments at the hospital.
- **Patient Consents:** View patients who have granted this hospital access to their records.

### UI notes
- Show/hide password toggle on **every** password and retype-password input.
- Accessible controls: labels, `aria-invalid`, `aria-describedby`, `aria-label`/`aria-pressed` on toggle, focus outlines, keyboard-navigable.
- Responsive: mobile-first, stacked forms on small screens, grid dashboards.
- **No forgot-password** (out of scope).
- Generated IDs (patientId/docId/hospitalId) displayed prominently on dashboards; logout in top nav.

## Assumptions (for Stage 4)
1. No local MongoDB was available, so backend tests cover pure logic; integration tests against a live DB can be added later.
2. Prototype stores `aadhaar` as plaintext with explicit TODOs (hash/encrypt, never log, never return).
3. Admin is session-based via `PRANA_ADMIN_CODE`; no admin model yet.
4. Doctor `verificationStatus` represents hospital membership verification (pending = applied, verified = approved member, rejected = turned away).
5. Doctor `hospitalId` is a plain string reference to `Hospital.hospitalId` (single-hospital membership).
6. Hospital verification requests are tracked via Doctor's `hospitalId` + `verificationStatus` fields (no separate request collection in prototype).

## Known Issue (Stage 2 reload hydration)
**AuthContext / `GET /api/auth/me` hydration:** On page reload, `AuthContext` calls `authAPI.me()` to restore session state. If the backend session cookie is not yet available or the DB call within `/api/auth/me` is slow, the dashboard may briefly flash `loading: true` and then redirect to `/login` before the session is fully established. This is a known Stage 2 limitation to be fixed in a dedicated polish pass (e.g., persist auth state in localStorage as a fast fallback, or retry `me()` with backoff).

## Seeded credentials (all passwords `password@123`)
Run `npm run seed` (requires MongoDB). Seeds 3 patients, 5 doctors (mixed verification statuses), 5 hospitals (3 verified including Apollo Hyderabad near `[78.4867, 17.3850]`, 2 pending). Sample Stage 3 data: Dr. Anita Rao affiliated with City General Hospital; a medical record, consent, and audit log entry for patient Ramesh Sharma. Any seeded account can log in with `password@123`.

## Verification summary (Stage 3)
- `npm test` (backend): **54 passing, 0 failing**
- `npm run build` (frontend): **zero errors**
- Next step: Stage 4 (patient-facing features, appointment booking, etc.)