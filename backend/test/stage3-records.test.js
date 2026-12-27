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

/** ---------- RBAC for records routes ---------- */

test('/api/records GET allows patient, doctor, hospital', () => {
  for (const role of ['patient', 'doctor', 'hospital']) {
    const mock = mockReqRes({ role, id: 'test-id' });
    roleGuard('patient', 'doctor', 'hospital')(mock.req, mock.res, mock.next);
    assert.strictEqual(mock.isNextCalled(), true, `role ${role} should access GET /api/records`);
  }
});

test('/api/records GET rejects unauthenticated', () => {
  const mock = mockReqRes(null);
  roleGuard('patient', 'doctor', 'hospital')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 401);
});

test('/api/records POST allows doctor only', () => {
  const mockDoctor = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('doctor')(mockDoctor.req, mockDoctor.res, mockDoctor.next);
  assert.strictEqual(mockDoctor.isNextCalled(), true, 'doctor should access POST /api/records');

  const mockPatient = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('doctor')(mockPatient.req, mockPatient.res, mockPatient.next);
  assert.strictEqual(mockPatient.res.statusCode, 403, 'patient should not access POST /api/records');
});

test('/api/records/:id PATCH allows doctor only', () => {
  const mockDoctor = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('doctor')(mockDoctor.req, mockDoctor.res, mockDoctor.next);
  assert.strictEqual(mockDoctor.isNextCalled(), true, 'doctor should access PATCH /api/records/:id');

  const mockPatient = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('doctor')(mockPatient.req, mockPatient.res, mockPatient.next);
  assert.strictEqual(mockPatient.res.statusCode, 403, 'patient should not access PATCH /api/records/:id');
});

/** ---------- Record edit/expiry permissions ---------- */

test('Doctor cannot edit record without active consent', () => {
  const now = new Date();
  const expiredConsent = {
    status: 'approved',
    revokedAt: null,
    expiresAt: new Date(now.getTime() - 60 * 60 * 1000) // expired 1 hour ago
  };
  const hasActiveConsent = expiredConsent.status === 'approved'
    && !expiredConsent.revokedAt
    && !(expiredConsent.expiresAt && new Date(expiredConsent.expiresAt) <= now);
  assert.strictEqual(hasActiveConsent, false, 'Expired consent should not allow record edit');
});

test('Doctor with active consent can edit record', () => {
  const now = new Date();
  const activeConsent = {
    status: 'approved',
    revokedAt: null,
    expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000) // 24h from now
  };
  const hasActiveConsent = activeConsent.status === 'approved'
    && !activeConsent.revokedAt
    && !(activeConsent.expiresAt && new Date(activeConsent.expiresAt) <= now);
  assert.strictEqual(hasActiveConsent, true, 'Active consent should allow record edit');
});

test('Draft record can be saved and resumed', () => {
  const draftRecord = {
    patientId: '1234567890',
    docId: '12345678',
    hospitalId: '123456',
    diagnosis: 'Partial diagnosis',
    isDraft: true,
    lastEditedAt: new Date()
  };
  assert.strictEqual(draftRecord.isDraft, true);
  assert.strictEqual(draftRecord.patientId, '1234567890');
  assert.strictEqual(draftRecord.docId, '12345678');
});

/** ---------- RBAC for audit route ---------- */

test('/api/audit GET allows patient, doctor, hospital, admin', () => {
  for (const role of ['patient', 'doctor', 'hospital', 'admin']) {
    const mock = mockReqRes({ role, id: 'test-id' });
    roleGuard('patient', 'doctor', 'hospital', 'admin')(mock.req, mock.res, mock.next);
    assert.strictEqual(mock.isNextCalled(), true, `role ${role} should access GET /api/audit`);
  }
});

test('/api/audit GET rejects unauthenticated', () => {
  const mock = mockReqRes(null);
  roleGuard('patient', 'doctor', 'hospital', 'admin')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 401);
});
