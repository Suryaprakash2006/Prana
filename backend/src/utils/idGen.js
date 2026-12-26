/**
 * Pure numeric ID generators for PRANA prototype.
 * Returns zero-padded numeric strings of exactly `length` digits.
 * First digit is always 1-9 so the value is truly `length` digits.
 *
 * NOTE: uniqueness against the DB is enforced by the model's unique index
 * (and a pre-save retry loop). These helpers themselves are pure.
 */
export function generateNumericId(length) {
  if (!Number.isInteger(length) || length < 1) {
    throw new Error('idGen: length must be a positive integer');
  }
  const min = Math.pow(10, length - 1); // e.g. 1000..0
  const max = Math.pow(10, length) - 1; // e.g. 9999..9
  return String(Math.floor(Math.random() * (max - min + 1)) + min);
}

export function generatePatientId() {
  return generateNumericId(10); // 10-digit numeric patientId
}

export function generateDocId() {
  return generateNumericId(8); // 8-digit numeric docId
}

export function generateHospitalId() {
  return generateNumericId(6); // 6-digit numeric hospitalId
}
