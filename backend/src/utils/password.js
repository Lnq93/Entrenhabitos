import crypto from 'node:crypto';

const KEY_LENGTH = 64;

/**
 * Hashea una contrasena con scrypt y salt criptografico.
 * @param {string} plain Contrasena en texto plano
 * @param {string|null} providedSalt Salt opcional determinista (solo para semillas/tests)
 * @returns {string} Hash en formato scrypt$salt$derivedHex
 */
export function hashPassword(plain, providedSalt = null) {
  if (typeof plain !== 'string' || plain.length === 0) {
    throw new Error('La contrasena no puede estar vacia');
  }
  const salt = providedSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(plain, salt, KEY_LENGTH).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Verifica una contrasena en texto plano contra un hash scrypt almacenado en tiempo constante.
 * @param {string} plain Contrasena en texto plano
 * @param {string} stored Hash almacenado
 * @returns {boolean}
 */
export function verifyPassword(plain, stored) {
  if (typeof plain !== 'string' || typeof stored !== 'string') {
    return false;
  }
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  try {
    const derived = crypto.scryptSync(plain, salt, KEY_LENGTH);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}
