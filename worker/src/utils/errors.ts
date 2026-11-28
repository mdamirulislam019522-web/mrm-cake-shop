export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const Errors = {
  badRequest: (message: string, code = 'BAD_REQUEST') =>
    new AppError(400, code, message),
  unauthorized: (message = 'Authentication required', code = 'UNAUTHORIZED') =>
    new AppError(401, code, message),
  forbidden: (message = 'Access denied', code = 'FORBIDDEN') =>
    new AppError(403, code, message),
  notFound: (message = 'Resource not found', code = 'NOT_FOUND') =>
    new AppError(404, code, message),
  conflict: (message: string, code = 'CONFLICT') =>
    new AppError(409, code, message),
  payloadTooLarge: (message = 'Request payload too large') =>
    new AppError(413, 'PAYLOAD_TOO_LARGE', message),
  rateLimited: (message = 'Too many attempts. Please wait before trying again.') =>
    new AppError(429, 'RATE_LIMITED', message),
  misconfigured: (message = 'Service configuration incomplete') =>
    new AppError(503, 'SERVICE_UNAVAILABLE', message),
  internal: () =>
    new AppError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.'),
};
