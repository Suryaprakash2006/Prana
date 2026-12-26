# PRANA — Stage 2 (Verification & Management)

PRANA Stage 2 adds verification workflows and management portals on top of Stage 1 authentication.
Backend + frontend built together; UI is built to its full Stage 2 scope (clean layout, clear hierarchy, accessible controls, responsive states).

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
SESSION_SECRET=prana-stage2-dev-secret-change-in-production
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
- Unique Aadhaar is enforced **separately** for Patient and Doctor (one Aadhaar → one patient; one Aadhaar → one doctor; no cross-check between them).

### Auth payloads

`POST /api/auth/register/*` and `POST /api/auth/login/*` return `{ message, user }` (never `passwordHash`, never `aadhaar`). `GET /api/auth/me` returns `{ user }` or `401 Not authenticated`.

The `user` object shape differs by role (backend `toPublicJSON()` omits `role` and `id` for patient/doctor/hospital; the frontend re-derives `role` from the login endpoint):

| Role | Key fields in `user` | ID field used by frontend |
|------|---------------------|---------------------------|
| **patient** | `name`, `email`, `phone`, `patientId` | `user.patientId` (10-digit) |
| **doctor** | `name`, `phone`, `email`, `docId`, `hospitalId`, `verificationStatus` | `user.docId` (8-digit) |
| **hospital** | `hospitalName`, `contact.email`, `hospitalId`, `verificationStatus` | `user.hospitalId` (6-digit) |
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

### Stage 2: Session payload (`GET /api/auth/me`)

The session user object includes role-specific fields:

| Role | Key fields in `user` | ID field used by frontend |
|------|---------------------|---------------------------|
| **patient** | `name`, `email`, `phone`, `patientId` | `user.patientId` (10-digit) |
| **doctor** | `name`, `phone`, `email`, `docId`, `hospitalId`, `verificationStatus` | `user.docId` (8-digit) |
| **hospital** | `hospitalName` (as `name`), `contact.email` (as `email`), `hospitalId`, `verificationStatus` | `user.hospitalId` (6-digit) |
| **admin** | `role: 'admin'`, `id: 'admin'`, `name`, `email` | `user.id` |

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

**Coordinate storage rules:**
- Stored as GeoJSON `Point` with `[longitude, latitude]` ordering (lon first, lat second)
- Coordinates are validated as finite JS numbers (BSON `Double`, never `int32`)
- No silent `[0, 0]` default — coordinates must be explicitly provided via browser geolocation at registration
- If geolocation permission is denied, the hospital is registered without coordinates (nearby search won't include it)

### Middleware & Auth Findings (Stage 2 audit)

**Route mounting order** (`backend/src/server.js`):
- `/api/auth` mounted first, then `/api/hospitals`, then `/api/doctors`
- Within `backend/src/routes/hospital.js`, `GET /verified` and `GET /nearby` are defined **before** `GET /:hospitalId` and `PATCH /:hospitalId/verify` to prevent Express route shadowing (where `:hospitalId` would otherwise match `/verified` or `/nearby` as a parameter value)
- No shadowing: `/api/hospitals/verified` and `/api/hospitals/nearby` are correctly matched as static routes, not as `:hospitalId` parameters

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

**Session user ID fields** (`sessionUser`):
- `patient` → `id` = `patientId` (10-digit)
- `doctor` → `id` = `docId` (8-digit)
- `hospital` → `id` = `hospitalId` (6-digit), plus `hospitalId` field
- `admin` → `id` = `'admin'`
- `passwordHash` and `aadhaar` are never included in session user

### Seed data
- 3 patients, 5 doctors (mixed verification statuses), 5 hospitals (3 verified including Apollo Hyderabad near `[78.4867, 17.3850]`, 2 pending)
- All seeded accounts use password `password@123`

### Tests
35 unit tests (ID generation, password hashing, Zod schemas, roleGuard middleware, sessionUser normalization, /api/auth/me behavior, hospital route RBAC). They exercise pure logic only — no live MongoDB is required — because no MongoDB server was available in this environment at build-verification time. `npm test` → **35 pass, 0 fail**.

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
| `/dashboard/doctor` | doctor | Doctor portal — ID, verification, hospital membership |
| `/dashboard/hospital` | hospital | Hospital portal — PRANA verification status, doctor management |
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

### Stage 2 behaviors

**PRANA Admin — Hospital Verification:**
- Lists all hospitals with their verification status (pending/verified/rejected).
- Pending hospitals can be approved or rejected from the list or detail view.
- Hospital detail shows CEA number, location, contact, and affiliated doctor count.

**Hospital Portal — Two-Tier Doctor Verification:**
- Tier 1: If the hospital is not PRANA-verified (`verificationStatus !== 'verified'`), shows "Verification Pending" and hides doctor management.
- Tier 2: Once PRANA-verified, shows "Doctor Requests" (approve/reject pending doctors) and "Doctors List" (view verified doctors, revoke/remove).

**Doctor Portal — Single-Hospital Membership:**
- When unverified (no hospital affiliation), shows "Apply to Hospital" linking to verified hospital search.
- When a request is pending, shows pending status and waits for hospital response.
- When rejected, allows re-applying to another verified hospital.
- When approved (verified + hospitalId), hides application controls and shows affiliation info.
- Only after revocation by the hospital can the doctor apply again.

**Nearest Hospital Discovery (GeoJSON 2dsphere):**
- Backend: `GET /api/hospitals/nearby?lat=&lon=&radiusKm=` returns verified hospitals sorted by distance.
- Frontend: auto-requests geolocation on page load; if permission denied, clearly displays "Permissions are not given" and disables geo lookup gracefully.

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

## Stage 3: Core Clinical Records, Appointments & Consent

### New Data Models

| Model | Key Fields | Notes |
|-------|-----------|-------|
| **MedicalRecord** | patientId, docId, hospitalId, diagnosis, notes, vitals, prescriptions, attachments, tags | EHR entries created by verified doctors |
| **Appointment** | patientId, docId, hospitalId, scheduledSlot, status (`requested\|confirmed\|completed\|cancelled`) | Booking lifecycle managed by patient/doctor/hospital |
| **AccessConsent** | patientId, granteeType (`doctor\|hospital`), granteeId, scope, expiresAt, revokedAt | Patient grants/revokes record access |
| **AuditLog** | action, actorId, actorRole, targetType, targetId, details | Immutable-style append-only trail (no updates/deletes) |

### Stage 3: Medical Records API (`/api/records`)

All endpoints require `roleGuard`.

| Route | Method | Allowed Roles | Body | Notes |
|-------|--------|---------------|------|-------|
| `/api/records` | GET | patient, doctor, hospital | — | Patient reads own records; doctor/hospital reads records with active consent |
| `/api/records` | POST | doctor | `{ patientId, diagnosis, notes, vitals, prescriptions, attachments?, tags? }` | Verified doctor affiliated with a hospital creates a record |

### Stage 3: Appointments API (`/api/appointments`)

All endpoints require `roleGuard`.

| Route | Method | Allowed Roles | Body | Notes |
|-------|--------|---------------|------|-------|
| `/api/appointments` | GET | patient, doctor, hospital | — | Each role sees their own appointments |
| `/api/appointments` | POST | patient | `{ docId, hospitalId, scheduledSlot }` | Patient books with verified doctor at verified hospital |
| `/api/appointments/:id/status` | PATCH | doctor, hospital | `{ status: 'confirmed\|completed\|cancelled' }` | Doctor/hospital updates appointment status |

### Stage 3: Consents API (`/api/consents`)

All endpoints require `roleGuard`.

| Route | Method | Allowed Roles | Body | Notes |
|-------|--------|---------------|------|-------|
| `/api/consents` | GET | patient | — | Patient lists their consents |
| `/api/consents` | POST | patient | `{ granteeType, granteeId, scope?, expiresAt? }` | Patient grants record access |
| `/api/consents/:id/revoke` | PATCH | patient | — | Patient revokes a consent |

### Stage 3: UI Routes

| Route | Access | Description |
|-------|--------|-------------|
| `/dashboard/patient/appointments` | patient | Book and track appointments |
| `/dashboard/patient/records` | patient | Read-only medical records & prescriptions timeline |
| `/dashboard/patient/consents` | patient | Grant/revoke doctor/hospital record access |
| `/dashboard/doctor/appointments` | doctor | Queue for today's/upcoming appointments; confirm/complete/cancel |
| `/dashboard/doctor/records` | doctor | Create/view clinical records & prescriptions for consented patients |
| `/dashboard/hospital/appointments` | hospital | Appointment oversight across all doctors at the hospital |
| `/dashboard/hospital/consents` | hospital | Patient consents scoped to this hospital's `hospitalId` |

### Stage 3 Behaviors

**Patient Portal:**
- Book appointments with verified doctors at verified hospitals
- View medical records & prescriptions (read-only, only from consenting doctors)
- Grant/revoke record access to doctors and hospitals via Consent & Access Log

**Doctor Portal:**
- View appointment queue (today's/upcoming); confirm/complete/cancel appointments
- Create clinical records & prescriptions only for patients who have granted consent
- Must be verified + affiliated with a hospital to create records

**Hospital Portal:**
- View all appointments at the hospital (oversight across all doctors)
- View patient consents scoped to this hospital's `hospitalId`

### Known Issue (Session / Profile Hydration)
`GET /api/auth/me` now re-fetches the latest `Patient`, `Doctor`, or `Hospital` record from MongoDB on every call so `verificationStatus`, `hospitalId`, and role-specific IDs are always current (not a frozen session snapshot). The frontend `AuthContext` normalizes the user on mount via `normalizeUser(role, user)` and uses functional state updates in `refreshUser()` to avoid stale closures. On mount and window `focus`, dashboards re-fetch `authAPI.me()` so approvals/rejections made elsewhere reflect immediately without re-login. If the DB is unavailable, `/api/auth/me` falls back to the session user.

### Seed Data
- 3 patients, 5 doctors (mixed verification statuses), 5 hospitals (3 verified including Apollo Hyderabad near `[78.4867, 17.3850]`, 2 pending)
- Sample Stage 3 data: Dr. Anita Rao affiliated with City General Hospital; a medical record, consent, and appointment for patient Ramesh Sharma
- All seeded accounts use password `password@123`

## Tests
46 unit tests (ID generation, password hashing, Zod schemas, roleGuard middleware, sessionUser normalization, /api/auth/me behavior, hospital route RBAC, Stage 3 route RBAC for records/appointments/consents). They exercise pure logic only — no live MongoDB is required. `npm test` → **46 pass, 0 fail**.

## Verification summary (Stage 3)
- `npm test` (backend): **46 passing, 0 failing**
- `npm run build` (frontend): **zero errors**
