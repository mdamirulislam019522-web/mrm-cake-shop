import { ApiErrorResponse, ApiSuccessResponse } from '../types/api';
import { Env } from '../types/env';
import { AppError } from './errors';

export function resolveAllowedOrigin(
  candidateOrigin: string | null,
  env: Env
): string | null {
  if (!candidateOrigin || !env.ALLOWED_ORIGIN) return null;
  const trimmedCandidate = candidateOrigin.trim();
  const allowedList = env.ALLOWED_ORIGIN.split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item !== '*');
  return allowedList.includes(trimmedCandidate) ? trimmedCandidate : null;
}

export function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  const matchedOrigin = resolveAllowedOrigin(origin, env);

  if (!matchedOrigin) {
    return {
      Vary: 'Origin',
    };
  }

  return {
    'Access-Control-Allow-Origin': matchedOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

export type CachePolicy = 'private-no-store' | 'public-cache' | 'public-no-store';

export function buildSecurityHeaders(cachePolicy: CachePolicy | boolean): Record<string, string> {
  const resolvedPolicy: CachePolicy =
    typeof cachePolicy === 'boolean'
      ? cachePolicy
        ? 'private-no-store'
        : 'public-no-store'
      : cachePolicy;

  const headers: Record<string, string> = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  };

  if (resolvedPolicy === 'private-no-store') {
    headers['Cache-Control'] = 'no-store, no-cache, must-revalidate, private';
    headers['Pragma'] = 'no-cache';
  } else if (resolvedPolicy === 'public-cache') {
    headers['Cache-Control'] = 'public, max-age=60, stale-while-revalidate=300';
  } else {
    headers['Cache-Control'] = 'no-store';
  }

  return headers;
}

export function jsonSuccess<T>(
  data: T,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    data,
  };
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

export function jsonError(
  err: unknown,
  extraHeaders: Record<string, string> = {}
): Response {
  const appErr =
    err instanceof AppError
      ? err
      : new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.');

  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code: appErr.code,
      message: appErr.message,
    },
  };

  return new Response(JSON.stringify(payload), {
    status: appErr.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}
