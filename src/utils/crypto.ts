// Web Crypto API password hashing (SHA-256 + per-user random salt) for Local/Lab mode
// Cloud mode uses PostgreSQL pgcrypto bcrypt on the server side.

export function generateSalt(length = 16): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hashHex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  return `${salt}$${hashHex}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 2) return false;
  const [salt] = parts;
  const computed = await hashPassword(password, salt);
  return computed === storedHash;
}

export interface PasswordStrengthResult {
  score: number; // 0 to 100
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
  '123456', '12345678', 'password', 'ctump@2026', 'admin123', 'admin@123',
  'qwerty', 'sinhvien', 'benhvien', 'abcdef', '00000000',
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
