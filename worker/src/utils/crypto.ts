const encoder = new TextEncoder();

export const PASSWORD_HASH_VERSION = 'v1';
export const PASSWORD_HASH_ALGO = 'pbkdf2-sha256';
export const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const DERIVED_KEY_BYTES = 32;

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateRandomToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const byteA = i < a.length ? a[i] : 0;
    const byteB = i < b.length ? b[i] : 0;
    diff |= byteA ^ byteB;
  }
  return diff === 0;
}

export function constantTimeEqualStrings(a: string, b: string): boolean {
  return constantTimeEqual(encoder.encode(a), encoder.encode(b));
}

async function derivePbkdf2Bits(
  password: string,
  salt: Uint8Array,
  iterations: number
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBuffer = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt.buffer as ArrayBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    DERIVED_KEY_BYTES * 8
  );

  return new Uint8Array(derivedBuffer);
}

export interface PasswordHashResult {
  versionedHash: string;
  salt: string;
}

export async function hashPassword(password: string): Promise<PasswordHashResult> {
  const saltBytes = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(saltBytes);
  const derived = await derivePbkdf2Bits(password, saltBytes, PBKDF2_ITERATIONS);

  const salt = toBase64Url(saltBytes);
  const hash = toBase64Url(derived);
  const versionedHash = `${PASSWORD_HASH_VERSION}$${PASSWORD_HASH_ALGO}$${PBKDF2_ITERATIONS}$${salt}$${hash}`;

  return { versionedHash, salt };
}

export async function verifyPassword(
  password: string,
  storedVersionedHash: string
): Promise<boolean> {
  const parts = storedVersionedHash.split('$');
  if (parts.length !== 5) return false;

  const [version, algo, iterStr, saltB64, hashB64] = parts;
  if (version !== PASSWORD_HASH_VERSION || algo !== PASSWORD_HASH_ALGO) {
    return false;
  }

  const iterations = Number(iterStr);
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 100_000) {
    return false;
  }

  try {
    const saltBytes = fromBase64Url(saltB64);
    const expectedHash = fromBase64Url(hashB64);
    const candidateHash = await derivePbkdf2Bits(password, saltBytes, iterations);
    return constantTimeEqual(candidateHash, expectedHash);
  } catch {
    return false;
  }
}

export async function hmacSha256Hex(secret: string, value: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  const bytes = new Uint8Array(signature);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
