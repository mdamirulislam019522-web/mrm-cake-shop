import { SessionService } from '../services/session.service';
import { RequestContext } from '../types/api';
import { getSessionCookieName, parseCookies } from '../utils/cookies';
import { Errors } from '../utils/errors';

export async function requireAuthentication(
  ctx: RequestContext,
  sessionService: SessionService
): Promise<void> {
  const isProduction = ctx.env.ENVIRONMENT === 'production';
  const cookieName = getSessionCookieName(isProduction);
  const cookies = parseCookies(ctx.request.headers.get('Cookie'));
  const rawToken = cookies[cookieName];

  if (!rawToken || rawToken.length < 16) {
    throw Errors.unauthorized('Authentication required.');
  }

  const session = await sessionService.validateSessionToken(rawToken);
  if (!session) {
    throw Errors.unauthorized('Session is invalid or has expired.');
  }

  ctx.auth = {
    adminId: session.admin_id,
    email: session.admin_email,
    role: 'SHOP_ADMIN',
    sessionId: session.session_id,
    csrfTokenHash: session.csrf_token_hash,
    lastLoginAt: session.admin_last_login_at,
  };
}
