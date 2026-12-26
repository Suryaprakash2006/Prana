import { test } from 'node:test';
import assert from 'node:assert';
import {
  generateNumericId,
  generatePatientId,
  generateDocId,
  generateHospitalId
} from '../src/utils/idGen.js';

test('generateNumericId returns exactly `length` digits, first digit non-zero', () => {
  for (const length of [6, 8, 10]) {
    const id = generateNumericId(length);
    assert.strictEqual(typeof id, 'string');
    assert.strictEqual(id.length, length);
    assert.match(id, /^[1-9]\d*$/);
    assert.match(id, /^\d+$/);
  }
});

test('generatePatientId returns a 10-digit numeric string', () => {
  const id = generatePatientId();
  assert.strictEqual(id.length, 10);
  assert.match(id, /^[1-9]\d{9}$/);
});

test('generateDocId returns an 8-digit numeric string', () => {
  const id = generateDocId();
  assert.strictEqual(id.length, 8);
  assert.match(id, /^[1-9]\d{7}$/);
});

test('generateHospitalId returns a 6-digit numeric string', () => {
  const id = generateHospitalId();
  assert.strictEqual(id.length, 6);
  assert.match(id, /^[1-9]\d{5}$/);
});

test('generateNumericId maps distinct seeds to distinct, in-range IDs', () => {
  const originalRandom = Math.random;
  try {
    const seen = new Set();
    const seeds = [0, 0.1, 0.2, 0.5, 0.9, 0.99];
    for (const seed of seeds) {
      Math.random = () => seed;
      for (const len of [6, 8, 10]) {
        const id = generateNumericId(len);
        assert.strictEqual(id.length, len);
        assert.match(id, /^[1-9]\d*$/);
        const min = String(Math.pow(10, len - 1));
        const max = String(Math.pow(10, len) - 1);
        assert.ok(id >= min && id <= max, `${id} out of [${min}, ${max}]`);
        assert.ok(!seen.has(id), `duplicate ID ${id} for seed ${seed}, len ${len}`);
        seen.add(id);
      }
    }
  } finally {
    Math.random = originalRandom;
  }
});

test('generateNumericId throws on invalid length', () => {
  assert.throws(() => generateNumericId(0));
  assert.throws(() => generateNumericId(-1));
  assert.throws(() => generateNumericId(1.5));
});
