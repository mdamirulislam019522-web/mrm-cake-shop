import { Errors } from '../utils/errors';

export interface CreateReviewInput {
  customerName: string;
  productId: string;
  rating: number;
  reviewText: string;
}

export interface ModerateReviewInput {
  isApproved: boolean;
}

export function validateCreateReviewInput(body: unknown): CreateReviewInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid review payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  const customerName = typeof r.customerName === 'string' ? r.customerName.trim() : '';
  const productId = typeof r.productId === 'string' ? r.productId.trim() : '';
  const rating = r.rating;
  const reviewText = typeof r.reviewText === 'string' ? r.reviewText.trim() : '';

  if (customerName.length < 2 || customerName.length > 80) {
    throw Errors.badRequest('Name must be 2 to 80 characters.', 'VALIDATION_ERROR');
  }
  if (!productId || productId.length > 64) {
    throw Errors.badRequest('Valid productId is required.', 'VALIDATION_ERROR');
  }
  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw Errors.badRequest('Rating must be an integer between 1 and 5.', 'VALIDATION_ERROR');
  }
  if (reviewText.length < 10 || reviewText.length > 1000) {
    throw Errors.badRequest('Review text must be 10 to 1000 characters.', 'VALIDATION_ERROR');
  }

  return {
    customerName,
    productId,
    rating,
    reviewText,
  };
}

export function validateModerateReviewInput(body: unknown): ModerateReviewInput {
  if (!body || typeof body !== 'object') {
    throw Errors.badRequest('Invalid review moderation payload.', 'VALIDATION_ERROR');
  }
  const r = body as Record<string, unknown>;
  if (typeof r.isApproved !== 'boolean') {
    throw Errors.badRequest('isApproved must be a boolean.', 'VALIDATION_ERROR');
  }
  return { isApproved: r.isApproved };
}
