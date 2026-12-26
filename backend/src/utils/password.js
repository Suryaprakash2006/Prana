import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

/** Hash a plaintext password. Never store or log plaintext. */
export async function hashPassword(plain) {
  if (typeof plain !== 'string' || plain.length === 0) {
    throw new Error('password: plaintext must be a non-empty string');
  }
  return bcrypt.hash(plain, SALT_ROUNDS);
}

/** Compare plaintext against a stored hash. Returns boolean. */
export async function comparePassword(plain, hash) {
  if (typeof plain !== 'string' || typeof hash !== 'string') {
    return false;
  }
  return bcrypt.compare(plain, hash);
}
