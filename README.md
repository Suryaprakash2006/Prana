# PRANA — Stage 1 (Auth & Portals)

PRANA Stage 1 is a prototype authentication system with four account types:
**Patient, Doctor, Hospital, Admin**. Backend + frontend built together; UI is built to its full Stage 1 scope (clean layout, clear hierarchy, accessible controls, responsive states).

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
SESSION_SECRET=prana-stage1-dev-secret-change-in-production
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

### Tests
19 unit tests (ID generation, password hashing, Zod schemas). They exercise pure logic only — no live MongoDB is required — because no MongoDB server was available in this environment at build-verification time. `npm test` → **19 pass, 0 fail**.

## Frontend — `PRANA/frontend`

`npm run build` → **zero errors**. `.env.example`:
```
VITE_API_BASE_URL=http://localhost:4000
```
Dev proxy routes `/api` to `http://localhost:4000` with cookies.

### UI routes
| Route | Description |
|-------|-------------|
| `/` | Landing page with portal overview |
| `/login` | Patient/Doctor toggle login |
| `/register/patient` | Patient registration |
| `/register/doctor` | Doctor registration |
| `/hospital/login` | Hospital login |
| `/admin/login` | Admin login (10-digit code) |
| `/dashboard/patient`, `/dashboard/doctor`, `/dashboard/hospital`, `/dashboard/admin` | Portals (protected, show generated IDs + logout) |

### Route guards
- Every dashboard route is guarded by `ProtectedRoute` with an `allowedRoles` list matching exactly one role:
  - `/dashboard/patient` → `patient` only
  - `/dashboard/doctor` → `doctor` only
  - `/dashboard/hospital` → `hospital` only
  - `/dashboard/admin` → `admin` only
- A user who navigates to a dashboard not matching their role is redirected to their own dashboard (e.g., a doctor on `/dashboard/patient` goes to `/dashboard/doctor`).
- Unauthenticated users are redirected to `/login`.
- The top-bar portal label derives strictly from `user.role` (Doctor Portal / Hospital Portal / Patient Portal / Admin Portal); it never falls back to "Patient Portal" for non-patient sessions.
- On every login/register, `clearUser()` is called before `setCurrentUser()` so no previous role's state leaks into a new session.
- Role normalization: backend login/register responses for patient/doctor/hospital omit `role` (only admin includes it). The frontend re-derives `role` from the endpoint that produced the response via `normalizeUser(role, user)` and `routeForRole(role)`. If a role cannot be determined, navigation falls back to `/login` with an inline error message — never `/dashboard/undefined`.
- ErrorBoundary wraps every dashboard route so runtime errors show a clear "Something went wrong" message instead of a blank page.

### UI notes
- Show/hide password toggle on **every** password and retype-password input.
- Accessible controls: labels, `aria-invalid`, `aria-describedby`, `aria-label`/`aria-pressed` on toggle, focus outlines, keyboard-navigable.
- Responsive: mobile-first, stacked forms on small screens, grid dashboards.
- **No forgot-password** (out of Stage 1 scope).
- Generated IDs (patientId/docId/hospitalId) displayed prominently on dashboards; logout in top nav.

## Assumptions (for Stage 2)
1. No local MongoDB was available, so backend tests cover pure logic; integration tests against a live DB can be added in Stage 2.
2. Prototype stores `aadhaar` as plaintext with explicit TODOs (hash/encrypt, never log, never return).
3. Admin is session-based via `PRANA_ADMIN_CODE`; no admin model yet.
4. Doctor/hospital `verificationStatus` is set at registration/seed; actual verification workflow is Stage 2.
5. `hospitalId` on Doctor is a plain string reference to `Hospital.hospitalId` (single-hospital membership).

## Seeded credentials (all passwords `password@123`)
Run `npm run seed` (requires MongoDB). Seeds 3 patients, 3 doctors (mixed verification statuses), 2 hospitals. Generated IDs are printed by the seeder. Any seeded account can log in with `password@123`.

## Verification summary (Stage 1)
- `npm test` (backend): **19 passing, 0 failing**
- `npm run build` (frontend): **zero errors**
- Next step: Stage 2 (verification workflows, protected API middleware, doctor/hospital management)
