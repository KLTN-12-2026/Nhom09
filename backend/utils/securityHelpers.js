import crypto from 'crypto';

const DEFAULT_ADMIN_EMAIL = 'thanhtinnguyen870@gmail.com';
const BUILTIN_ADMIN_EMAILS = ['admin@foodcare.ai'];

export const getAdminEmails = () => {
  const configured = [
    process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL,
    process.env.SEED_ADMIN_EMAIL || '',
  ]
    .join(',')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return [...new Set([...configured, ...BUILTIN_ADMIN_EMAILS])];
};

export const isAdminEmail = (email) => {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  return getAdminEmails().includes(normalized);
};

export const escapeRegex = (value = '') =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const safeTimingEqualHex = (expectedHex, actualHex) => {
  if (typeof expectedHex !== 'string' || typeof actualHex !== 'string') {
    return false;
  }
  const normalizedExpected = expectedHex.trim().toLowerCase();
  const normalizedActual = actualHex.trim().toLowerCase();
  if (!normalizedExpected || normalizedExpected.length !== normalizedActual.length) {
    return false;
  }
  try {
    const bufA = Buffer.from(normalizedExpected, 'hex');
    const bufB = Buffer.from(normalizedActual, 'hex');
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
};

export const isValidMediaUrl = (value) => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};
