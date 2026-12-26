import { test } from 'node:test';
import assert from 'node:assert';
import { roleGuard } from '../src/middleware/role.js';
import { sessionUser } from '../src/controllers/authController.js';

/** Create a mock Express request/response/next for middleware testing */
function mockReqRes(sessionUserObj = null) {
  const req = { session: { user: sessionUserObj } };
  const res = {
    statusCode: 200,
    _body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this._body = body; return this; }
  };
  let nextCalled = false;
  const next = () => { nextCalled = true; };
  return { req, res, next, isNextCalled: () => nextCalled };
}

/** ---------- roleGuard middleware tests ---------- */

test('roleGuard returns 401 when no user in session', () => {
  const mock = mockReqRes(null);
  roleGuard('doctor', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 401);
  assert.strictEqual(mock.res._body.error, 'Authentication required');
  assert.strictEqual(mock.isNextCalled(), false);
});

test('roleGuard returns 401 when user has no role', () => {
  const mock = mockReqRes({ id: '123' });
  roleGuard('doctor', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 401);
  assert.strictEqual(mock.res._body.error, 'Authentication required');
});

test('roleGuard returns 403 for wrong role', () => {
  const mock = mockReqRes({ role: 'patient', id: '123' });
  roleGuard('doctor', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 403);
  assert.ok(mock.res._body.error.includes("Role 'patient' not authorized"));
  assert.strictEqual(mock.isNextCalled(), false);
});

test('roleGuard calls next for matching role', () => {
  const mock = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('doctor', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 200);
  assert.strictEqual(mock.isNextCalled(), true);
});

test('roleGuard /nearby allows patient, doctor, hospital, admin', () => {
  for (const role of ['patient', 'doctor', 'hospital', 'admin']) {
    const mock = mockReqRes({ role, id: '123' });
    roleGuard('patient', 'doctor', 'hospital', 'admin')(mock.req, mock.res, mock.next);
    assert.strictEqual(mock.isNextCalled(), true, `role ${role} should be allowed on /nearby`);
  }
});

test('roleGuard /nearby rejects unauthenticated', () => {
  const mock = mockReqRes(null);
  roleGuard('patient', 'doctor', 'hospital', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 401);
  assert.strictEqual(mock.isNextCalled(), false);
});

/** ---------- sessionUser tests ---------- */

test('sessionUser returns patientId as id for patient role', () => {
  const user = { _id: { toString: () => '507f1f77bcf86cd799439011' }, patientId: '1234567890', name: 'John', email: 'john@example.com' };
  const result = sessionUser('patient', user);
  assert.strictEqual(result.role, 'patient');
  assert.strictEqual(result.id, '1234567890');
  assert.strictEqual(result.name, 'John');
  assert.strictEqual(result.email, 'john@example.com');
});

test('sessionUser returns docId as id for doctor role', () => {
  const user = { _id: { toString: () => '507f1f77bcf86cd799439011' }, docId: '12345678', name: 'Dr. X', email: 'dr@example.com' };
  const result = sessionUser('doctor', user);
  assert.strictEqual(result.role, 'doctor');
  assert.strictEqual(result.id, '12345678');
  assert.strictEqual(result.name, 'Dr. X');
  assert.strictEqual(result.email, 'dr@example.com');
});

test('sessionUser returns hospitalId as id for hospital role', () => {
  const user = { _id: { toString: () => '507f1f77bcf86cd799439011' }, hospitalId: '123456', hospitalName: 'City Hospital', contact: { email: 'info@hospital.example' } };
  const result = sessionUser('hospital', user);
  assert.strictEqual(result.role, 'hospital');
  assert.strictEqual(result.id, '123456');
  assert.strictEqual(result.name, 'City Hospital');
  assert.strictEqual(result.email, 'info@hospital.example');
  assert.strictEqual(result.hospitalId, '123456');
});

test('sessionUser falls back to _id when role-specific field is missing', () => {
  const user = { _id: { toString: () => '507f1f77bcf86cd799439011' }, name: 'John', email: 'john@example.com' };
  const result = sessionUser('patient', user);
  assert.strictEqual(result.id, '507f1f77bcf86cd799439011');
});

test('sessionUser never includes passwordHash or aadhaar', () => {
  const user = { _id: { toString: () => '507f1f77bcf86cd799439011' }, patientId: '1234567890', name: 'John', email: 'john@example.com', passwordHash: 'hashed', aadhaar: '111111111111' };
  const result = sessionUser('patient', user);
  assert.strictEqual(result.passwordHash, undefined);
  assert.strictEqual(result.aadhaar, undefined);
});

/** ---------- auth /me controller behavior ---------- */

test('GET /api/auth/me returns 401 when no session user', async () => {
  const { me } = await import('../src/controllers/authController.js');
  const req = { session: { user: null } };
  const res = {
    statusCode: 200,
    _body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this._body = body; return this; }
  };
  await me(req, res);
  assert.strictEqual(res.statusCode, 401);
  assert.strictEqual(res._body.error, 'Not authenticated');
});

test('GET /api/auth/me returns user without passwordHash', async () => {
  const { me } = await import('../src/controllers/authController.js');
  // sessionUser never includes passwordHash, so mock session reflects real behavior
  const sessionUserObj = { role: 'doctor', id: '12345678', name: 'Dr. X', email: 'dr@example.com' };
  const req = { session: { user: sessionUserObj } };
  const res = {
    statusCode: 200,
    _body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this._body = body; return this; }
  };
  await me(req, res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(res._body.user.role, 'doctor');
  assert.strictEqual(res._body.user.id, '12345678');
  assert.strictEqual(res._body.user.passwordHash, undefined);
});

/** ---------- Hospital route RBAC summary ---------- */

test('hospitals/verified allows doctor and admin only', () => {
  // doctor allowed
  let mock = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('doctor', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.isNextCalled(), true);

  // admin allowed
  mock = mockReqRes({ role: 'admin', id: 'admin' });
  roleGuard('doctor', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.isNextCalled(), true);

  // patient rejected
  mock = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('doctor', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 403);
  assert.strictEqual(mock.isNextCalled(), false);

  // hospital rejected
  mock = mockReqRes({ role: 'hospital', id: '123456' });
  roleGuard('doctor', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 403);
  assert.strictEqual(mock.isNextCalled(), false);
});

test('hospitals/nearby allows patient, doctor, hospital, admin', () => {
  for (const role of ['patient', 'doctor', 'hospital', 'admin']) {
    const mock = mockReqRes({ role, id: 'test-id' });
    roleGuard('patient', 'doctor', 'hospital', 'admin')(mock.req, mock.res, mock.next);
    assert.strictEqual(mock.isNextCalled(), true, `role ${role} should access /nearby`);
  }
});

test('hospitals/nearby rejects unauthenticated', () => {
  const mock = mockReqRes(null);
  roleGuard('patient', 'doctor', 'hospital', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 401);
  assert.strictEqual(mock.isNextCalled(), false);
});
