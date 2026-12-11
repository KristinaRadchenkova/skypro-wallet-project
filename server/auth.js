import crypto from 'node:crypto';

const KEY_LENGTH = 64;

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const passwordHash = crypto.scryptSync(String(password), salt, KEY_LENGTH).toString('hex');
  return { salt, passwordHash };
}

export function verifyPassword(password, salt, passwordHash) {
  if (!salt || !passwordHash) return false;

  const hash = crypto.scryptSync(String(password), salt, KEY_LENGTH);
  const expected = Buffer.from(passwordHash, 'hex');

  return expected.length === hash.length && crypto.timingSafeEqual(hash, expected);
}

export function createSessionToken(userId, secret, ttlMs) {
  const expiresAt = Date.now() + ttlMs;
  const payload = `${userId}.${expiresAt}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${signature}`;
}

export function readSessionToken(token, secret) {
  if (typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [userId, expiresAtRaw, signature] = parts;
  const expiresAt = Number(expiresAtRaw);
  if (!userId || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${userId}.${expiresAt}`)
    .digest('hex');

  const given = Buffer.from(signature, 'hex');
  const valid =
    given.length === Buffer.byteLength(expected, 'hex') &&
    crypto.timingSafeEqual(given, Buffer.from(expected, 'hex'));

  return valid ? { userId, expiresAt } : null;
}
