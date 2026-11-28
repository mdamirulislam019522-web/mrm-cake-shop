import { SessionService } from '../services/session.service';
import { RequestContext } from '../types/api';
import { Env } from '../types/env';
import { constantTimeEqualStrings } from '../utils/crypto';
import { Errors } from '../utils/errors';
import { resolveAllowedOrigin } from '../utils/response';

const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function validateAllowedOrigin(request: Request, env: Env): void {
  if (!STATE_CHANGING_METHODS.has(request.method)) {
    return;
  }

  const origin = request.headers.get('Origin');
  const referer = request.headers.get('Referer');

  if (origin) {
    if (!resolveAllowedOrigin(origin, env)) {
      throw Errors.forbidden('Request origin is not permitted.', 'INVALID_ORIGIN');
    }
    return;
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!resolveAllowedOrigin(refOrigin, env)) {
        throw Errors.forbidden('Request referer origin is not permitted.', 'INVALID_ORIGIN');
      }
      return;
    } catch {
      throw Errors.forbidden('Invalid request referer.', 'INVALID_ORIGIN');
    }
  }

  throw Errors.forbidden('Origin header is required for state-changing requests.', 'MISSING_ORIGIN');
}

export async function requireCsrfProtection(
  ctx: RequestContext,
  sessionService: SessionService
): Promise<void> {
  if (!STATE_CHANGING_METHODS.has(ctx.request.method)) {
    return;
  }

  validateAllowedOrigin(ctx.request, ctx.env);

  if (!ctx.auth) {
    throw Errors.unauthorized('Authentication required.');
  }

  const csrfToken = ctx.request.headers.get('X-CSRF-Token');
  if (!csrfToken || csrfToken.length < 16) {
    throw Errors.forbidden('Missing CSRF verification token.', 'CSRF_REQUIRED');
  }

  const candidateHash = await sessionService.hashCsrfToken(csrfToken);
  if (!constantTimeEqualStrings(candidateHash, ctx.auth.csrfTokenHash)) {
    throw Errors.forbidden('Invalid CSRF verification token.', 'CSRF_INVALID');
  }
}
