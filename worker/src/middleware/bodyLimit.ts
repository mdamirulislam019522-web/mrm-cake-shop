import { Errors } from '../utils/errors';

const DEFAULT_MAX_BODY_BYTES = 64 * 1024; // 64 KB

export async function parseJsonBodyWithLimit<T = unknown>(
  request: Request,
  maxBytes = DEFAULT_MAX_BODY_BYTES
): Promise<T> {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength) {
    const numericLen = Number(contentLength);
    if (Number.isFinite(numericLen) && numericLen > maxBytes) {
      throw Errors.payloadTooLarge('Request body exceeds maximum allowed size.');
    }
  }

  const rawText = await request.text();
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > maxBytes) {
    throw Errors.payloadTooLarge('Request body exceeds maximum allowed size.');
  }

  if (!rawText.trim()) {
    throw Errors.badRequest('Request body is required.', 'EMPTY_BODY');
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    throw Errors.badRequest('Request body must be valid JSON.', 'INVALID_JSON');
  }
}
