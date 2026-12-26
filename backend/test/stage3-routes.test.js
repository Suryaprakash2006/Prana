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

/** ---------- Stage 3: Medical Records RBAC ---------- */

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
  const mock = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('doctor')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.isNextCalled(), true);

  const mock2 = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('doctor')(mock2.req, mock2.res, mock2.next);
  assert.strictEqual(mock2.res.statusCode, 403);
});

/** ---------- Stage 3: Appointments RBAC ---------- */

test('/api/appointments GET allows patient, doctor, hospital', () => {
  for (const role of ['patient', 'doctor', 'hospital']) {
    const mock = mockReqRes({ role, id: 'test-id' });
    roleGuard('patient', 'doctor', 'hospital')(mock.req, mock.res, mock.next);
    assert.strictEqual(mock.isNextCalled(), true, `role ${role} should access GET /api/appointments`);
  }
});

test('/api/appointments POST allows patient only', () => {
  const mock = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('patient')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.isNextCalled(), true);

  const mock2 = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('patient')(mock2.req, mock2.res, mock2.next);
  assert.strictEqual(mock2.res.statusCode, 403);
});

test('/api/appointments/:id/status PATCH allows doctor, hospital', () => {
  for (const role of ['doctor', 'hospital']) {
    const mock = mockReqRes({ role, id: 'test-id' });
    roleGuard('doctor', 'hospital')(mock.req, mock.res, mock.next);
    assert.strictEqual(mock.isNextCalled(), true, `role ${role} should access PATCH /api/appointments/:id/status`);
  }
});

test('/api/appointments/:id/status PATCH rejects patient', () => {
  const mock = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('doctor', 'hospital')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.res.statusCode, 403);
});

/** ---------- Stage 3: Consents RBAC ---------- */

test('/api/consents GET allows patient only', () => {
  const mock = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('patient')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.isNextCalled(), true);

  const mock2 = mockReqRes({ role: 'doctor', id: '12345678' });
  roleGuard('patient')(mock2.req, mock2.res, mock2.next);
  assert.strictEqual(mock2.res.statusCode, 403);
});

test('/api/consents POST allows patient only', () => {
  const mock = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('patient')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.isNextCalled(), true);
});

test('/api/consents/:id/revoke PATCH allows patient only', () => {
  const mock = mockReqRes({ role: 'patient', id: '1234567890' });
  roleGuard('patient')(mock.req, mock.res, mock.next);
  assert.strictEqual(mock.isNextCalled(), true);

  const mock2 = mockReqRes({ role: 'hospital', id: '123456' });
  roleGuard('patient')(mock2.req, mock2.res, mock2.next);
  assert.strictEqual(mock2.res.statusCode, 403);
});

/** ---------- Stage 3: Unauthenticated access ---------- */

test('Stage 3 routes reject unauthenticated access', () => {
  const routes = [
    ['GET', '/api/records', ['patient', 'doctor', 'hospital']],
    ['POST', '/api/records', ['doctor']],
    ['GET', '/api/appointments', ['patient', 'doctor', 'hospital']],
    ['POST', '/api/appointments', ['patient']],
    ['PATCH', '/api/appointments/:id/status', ['doctor', 'hospital']],
    ['GET', '/api/consents', ['patient']],
    ['POST', '/api/consents', ['patient']],
    ['PATCH', '/api/consents/:id/revoke', ['patient']]
  ];

  for (const [method, path, allowedRoles] of routes) {
    const mock = mockReqRes(null);
    roleGuard(...allowedRoles)(mock.req, mock.res, mock.next);
    assert.strictEqual(mock.res.statusCode, 401, `${method} ${path} should return 401 when unauthenticated`);
    assert.strictEqual(mock.isNextCalled(), false, `${method} ${path} should not call next when unauthenticated`);
  }
});
