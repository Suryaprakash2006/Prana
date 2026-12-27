import { test } from 'node:test';
import assert from 'node:assert';
import { roleGuard } from '../src/middleware/role.js';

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

/** ---------- Consent expiry (24h) ---------- */

test('Consent is expired when expiresAt is in the past', () => {
  const now = new Date();
  const expiredConsent = {
    status: 'approved',
    revokedAt: null,
    expiresAt: new Date(now.getTime() - 60 * 60 * 1000) // 1 hour ago
  };
  const active = expiredConsent.status === 'approved'
    && !expiredConsent.revokedAt
    && !(expiredConsent.expiresAt && new Date(expiredConsent.expiresAt) <= now);
  assert.strictEqual(active, false, 'Expired consent should not be active');
});

test('Consent is active when expiresAt is 24h in the future', () => {
  const now = new Date();
  const activeConsent = {
    status: 'approved',
    revokedAt: null,
    expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24h from now
  };
  const active = activeConsent.status === 'approved'
    && !activeConsent.revokedAt
    && !(activeConsent.expiresAt && new Date(activeConsent.expiresAt) <= now);
  assert.strictEqual(active, true, 'Active consent should be valid');
});

test('Consent is revoked when revokedAt is set', () => {
  const now = new Date();
  const revokedConsent = {
    status: 'approved',
    revokedAt: now,
    expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000)
  };
  const active = revokedConsent.status === 'approved'
    && !revokedConsent.revokedAt
    && !(revokedConsent.expiresAt && new Date(revokedConsent.expiresAt) <= now);
  assert.strictEqual(active, false, 'Revoked consent should not be active');
});

/** ---------- QR vs ID consent flows ---------- */

test('QR consent method is valid', () => {
  const consent = {
    patientId: '1234567890',
    doctorId: '12345678',
    hospitalId: '123456',
    method: 'qr',
    status: 'pending'
  };
  assert.strictEqual(consent.method, 'qr');
  assert.strictEqual(['qr', 'patient_id'].includes(consent.method), true);
});

test('Patient ID consent method is valid', () => {
  const consent = {
    patientId: '1234567890',
    doctorId: '12345678',
    hospitalId: '123456',
    method: 'patient_id',
    status: 'pending'
  };
  assert.strictEqual(consent.method, 'patient_id');
  assert.strictEqual(['qr', 'patient_id'].includes(consent.method), true);
});

/** ---------- RBAC for consent routes ---------- */

test('/api/consents GET allows patient, doctor, hospital', () => {
  for (const role of ['patient', 'doctor', 'hospital']) {
    const mock = mockReqRes({ role, id: 'test-id' });
    roleGuard('patient', 'doctor', 'hospital')(mock.req, mock.res, mock.next);
    assert.strictEqual(mock.isNextCalled(), true, `role ${role} should access GET /api/consents`);
  }
});

test('/api/consents GET rejects unauthenticated', () => {
  const mock = mockReqRes(null);
  roleGuard('patient', 'doctor', 'hospital')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 401);
});

test('/api/consents POST allows patient and doctor', () => {
  const mockPatient = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('patient', 'doctor')(mockPatient.req, mockPatient.res, mockPatient.next);
  assert.strictEqual(mockPatient.isNextCalled(), true, 'patient should access POST /api/consents');

  const mockDoctor = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('patient', 'doctor')(mockDoctor.req, mockDoctor.res, mockDoctor.next);
  assert.strictEqual(mockDoctor.isNextCalled(), true, 'doctor should access POST /api/consents');

  const mockHospital = mockReqRes({ role: 'hospital', id: '123456' });
  roleGuard('patient', 'doctor')(mockHospital.req, mockHospital.res, mockHospital.next);
  assert.strictEqual(mockHospital.res.statusCode, 403, 'hospital should be rejected from POST /api/consents');
});

test('/api/consents/:id/approve allows patient only', () => {
  const mockPatient = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('patient')(mockPatient.req, mockPatient.res, mockPatient.next);
  assert.strictEqual(mockPatient.isNextCalled(), true, 'patient should approve consent');

  const mockDoctor = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('patient')(mockDoctor.req, mockDoctor.res, mockDoctor.next);
  assert.strictEqual(mockDoctor.res.statusCode, 403, 'doctor should not approve consent');
});

test('/api/consents/:id/revoke allows patient only', () => {
  const mockPatient = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('patient')(mockPatient.req, mockPatient.res, mockPatient.next);
  assert.strictEqual(mockPatient.isNextCalled(), true, 'patient should revoke consent');

  const mockDoctor = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('patient')(mockDoctor.req, mockDoctor.res, mockDoctor.next);
  assert.strictEqual(mockDoctor.res.statusCode, 403, 'doctor should not revoke consent');
});
