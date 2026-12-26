import { test } from 'node:test';
import assert from 'node:assert';
import { hashPassword, comparePassword } from '../src/utils/password.js';

test('hashPassword returns a bcrypt hash different from plaintext', async () => {
  const hash = await hashPassword('password@123');
  assert.strictEqual(typeof hash, 'string');
  assert.notStrictEqual(hash, 'password@123');
  assert.match(hash, /^\$2[ab]\$/);
});

test('comparePassword returns true for correct password', async () => {
  const hash = await hashPassword('password@123');
  assert.strictEqual(await comparePassword('password@123', hash), true);
});

test('comparePassword returns false for wrong password', async () => {
  const hash = await hashPassword('password@123');
  assert.strictEqual(await comparePassword('wrong', hash), false);
});

test('comparePassword returns false for malformed inputs', async () => {
  assert.strictEqual(await comparePassword('', 'somehash'), false);
  assert.strictEqual(await comparePassword('p', ''), false);
});
