// Strong Cryptographic Password Hashing (PBKDF2-HMAC-SHA256, 100,000 iterations + 128-bit random salt)
// Used in browser storage mode; Cloud mode uses PostgreSQL pgcrypto bcrypt (cost 12) on the server.

const PBKDF2_ITERATIONS = 100_000;

export function generateSalt(length = 16): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function derivePbkdf2Hex(password: string, saltHex: string, iterations: number): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password: string, salt = generateSalt()): Promise<string> {
  const derivedHex = await derivePbkdf2Hex(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${derivedHex}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');

  // Modern format: pbkdf2$<iterations>$<salt>$<hashHex>
  if (parts.length === 4 && parts[0] === 'pbkdf2') {
    const iterations = Number(parts[1]) || PBKDF2_ITERATIONS;
    const salt = parts[2];
    const expectedHex = parts[3];
    const computedHex = await derivePbkdf2Hex(password, salt, iterations);
    return constantTimeEqual(computedHex, expectedHex);
  }

  // Backward compatibility with legacy salted SHA-256 format: <salt>$<hashHex>
  if (parts.length === 2) {
    const [salt, expectedHex] = parts;
    const data = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const computedHex = Array.from(new Uint8Array(digest), (b) =>
      b.toString(16).padStart(2, '0')
    ).join('');
    return constantTimeEqual(computedHex, expectedHex);
  }

  return false;
}

export interface PasswordStrengthResult {
  score: number;
  label: 'Rất yếu' | 'Yếu' | 'Trung bình' | 'Mạnh' | 'Rất mạnh';
  entropyBits: number;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
    notCommon: boolean;
  };
  validForLoginChange: boolean;
}

const COMMON_WEAK = [
  '12345',
  '123456',
  '12345678',
  'password',
  'ctump@2026',
  'admin',
  'admin123',
  'admin@123',
  'qwerty',
  'sinhvien',
  'benhvien',
  'abcdef',
  '00000000',
];

export function evaluatePasswordStrength(pwd: string, blockedPassword = ''): PasswordStrengthResult {
  const lower = pwd.toLowerCase();
  const minLength = pwd.length >= 8;
  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasNumber = /\d/.test(pwd);
  const hasSpecial = /[^A-Za-z0-9]/.test(pwd);
  const notCommon =
    pwd.length > 0 &&
    !COMMON_WEAK.includes(lower) &&
    (!blockedPassword || pwd !== blockedPassword);

  let pool = 0;
  if (hasLower) pool += 26;
  if (hasUpper) pool += 26;
  if (hasNumber) pool += 10;
  if (hasSpecial) pool += 32;
  const entropyBits = pool > 0 ? Math.round(pwd.length * Math.log2(pool)) : 0;

  let score = 0;
  if (pwd.length >= 8) score += 20;
  if (pwd.length >= 12) score += 15;
  if (pwd.length >= 16) score += 10;
  if (hasUpper) score += 12;
  if (hasLower) score += 12;
  if (hasNumber) score += 12;
  if (hasSpecial) score += 14;
  if (notCommon) score += 5;
  else score = Math.min(score, 20);

  score = Math.min(100, score);

  let label: PasswordStrengthResult['label'] = 'Rất yếu';
  if (score >= 85) label = 'Rất mạnh';
  else if (score >= 70) label = 'Mạnh';
  else if (score >= 50) label = 'Trung bình';
  else if (score >= 30) label = 'Yếu';

  const validForLoginChange =
    minLength && hasUpper && hasLower && hasNumber && hasSpecial && notCommon;

  return {
    score,
    label,
    entropyBits,
    checks: { minLength, hasUpper, hasLower, hasNumber, hasSpecial, notCommon },
    validForLoginChange,
  };
}

export function countVietnameseWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}
