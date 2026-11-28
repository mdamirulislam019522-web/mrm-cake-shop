import { Errors } from '../utils/errors';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function validateEmail(email: unknown): string {
  if (typeof email !== 'string') {
    throw Errors.badRequest('A valid email address is required.', 'VALIDATION_ERROR');
  }
  const normalized = email.trim().toLowerCase();
  if (normalized.length < 5 || normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
    throw Errors.badRequest('Please enter a valid email address.', 'VALIDATION_ERROR');
  }
  return normalized;
}

export function validateStrongPassword(password: unknown): string {
  if (typeof password !== 'string') {
    throw Errors.badRequest('Password is required.', 'VALIDATION_ERROR');
  }
  if (password.length < 12 || password.length > 128) {
    throw Errors.badRequest(
      'Password must be between 12 and 128 characters.',
      'WEAK_PASSWORD'
    );
  }
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);

  if (!hasUpper || !hasLower || !hasDigit || !hasSpecial) {
    throw Errors.badRequest(
      'Password must include uppercase, lowercase, number, and special character.',
      'WEAK_PASSWORD'
    );
  }
  return password;
}

export function validateLoginInput(body: unknown): { email: string; password: string } {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid login payload.', 'VALIDATION_ERROR');
  }
  const record = body as Record<string, unknown>;
  const email = validateEmail(record.email);
  if (typeof record.password !== 'string' || record.password.length === 0 || record.password.length > 128) {
    throw Errors.badRequest('Password is required.', 'VALIDATION_ERROR');
  }
  return { email, password: record.password };
}

export function validateChangePasswordInput(body: unknown): {
  currentPassword: string;
  newPassword: string;
} {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid password update payload.', 'VALIDATION_ERROR');
  }
  const record = body as Record<string, unknown>;
  if (typeof record.currentPassword !== 'string' || record.currentPassword.length === 0) {
    throw Errors.badRequest('Current password is required.', 'VALIDATION_ERROR');
  }
  const newPassword = validateStrongPassword(record.newPassword);
  if (record.currentPassword === newPassword) {
    throw Errors.badRequest('New password must differ from current password.', 'VALIDATION_ERROR');
  }
  return {
    currentPassword: record.currentPassword,
    newPassword,
  };
}
