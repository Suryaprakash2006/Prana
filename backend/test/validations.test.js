import { test } from 'node:test';
import assert from 'node:assert';
import {
  patientRegisterSchema,
  doctorRegisterSchema,
  hospitalRegisterSchema,
  patientLoginSchema,
  doctorLoginSchema,
  hospitalLoginSchema,
  adminLoginSchema
} from '../src/validations/auth.js';

test('patientRegisterSchema accepts valid input', () => {
  const result = patientRegisterSchema.safeParse({
    name: 'Ramesh Sharma',
    email: 'ramesh@example.com',
    phone: '9876543210',
    aadhaar: '111111111111',
    password: 'password@123'
  });
  assert.strictEqual(result.success, true);
});

test('patientRegisterSchema rejects invalid input', () => {
  const bad = patientRegisterSchema.safeParse({
    name: 'A',
    email: 'not-email',
    phone: '123',
    aadhaar: 'short',
    password: 'short'
  });
  assert.strictEqual(bad.success, false);
  assert.ok(bad.error);
});

test('doctorRegisterSchema accepts valid input', () => {
  const result = doctorRegisterSchema.safeParse({
    name: 'Dr. Anita Rao',
    phone: '9123456701',
    email: 'anita@example.com',
    aadhaar: '444444444444',
    studyBackground: 'MBBS, MD',
    specialization: 'General Medicine',
    password: 'password@123',
    hospitalId: ''
  });
  assert.strictEqual(result.success, true);
});

test('doctorRegisterSchema rejects missing specialization', () => {
  const bad = doctorRegisterSchema.safeParse({
    name: 'Dr. X',
    phone: '9123456701',
    email: 'a@b.com',
    aadhaar: '444444444444',
    studyBackground: 'MBBS',
    specialization: '',
    password: 'password@123'
  });
  assert.strictEqual(bad.success, false);
});

test('hospitalRegisterSchema accepts valid input', () => {
  const result = hospitalRegisterSchema.safeParse({
    hospitalName: 'City General Hospital',
    ceaRegistrationNumber: 'CEA-1001',
    password: 'password@123',
    'location.city': 'Bengaluru',
    'contact.email': 'info@example.com'
  });
  assert.strictEqual(result.success, true);
});

test('patientLoginSchema accepts patientId or aadhaar', () => {
  const byId = patientLoginSchema.safeParse({ identifier: '1234567890', password: 'p@ss' });
  const byAadhaar = patientLoginSchema.safeParse({
    identifier: '111111111111',
    password: 'p@ss'
  });
  assert.strictEqual(byId.success, true);
  assert.strictEqual(byAadhaar.success, true);
});

test('doctorLoginSchema accepts docId or aadhaar', () => {
  const byId = doctorLoginSchema.safeParse({ identifier: '12345678', password: 'p@ss' });
  const byAadhaar = doctorLoginSchema.safeParse({
    identifier: '444444444444',
    password: 'p@ss'
  });
  assert.strictEqual(byId.success, true);
  assert.strictEqual(byAadhaar.success, true);
});

test('hospitalLoginSchema accepts hospitalId', () => {
  const ok = hospitalLoginSchema.safeParse({ hospitalId: '123456', password: 'p@ss' });
  assert.strictEqual(ok.success, true);
  const bad = hospitalLoginSchema.safeParse({ hospitalId: '', password: 'p@ss' });
  assert.strictEqual(bad.success, false);
});

test('adminLoginSchema requires a 10-digit code', () => {
  const ok = adminLoginSchema.safeParse({ code: '1234567890' });
  assert.strictEqual(ok.success, true);
  const short = adminLoginSchema.safeParse({ code: '123' });
  assert.strictEqual(short.success, false);
  const alpha = adminLoginSchema.safeParse({ code: 'abcdefghij' });
  assert.strictEqual(alpha.success, false);
});
