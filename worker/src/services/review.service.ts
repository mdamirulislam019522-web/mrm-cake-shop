import { ProductRepository } from '../repositories/product.repository';
import { ReviewRepository, ReviewRow } from '../repositories/review.repository';
import { Errors } from '../utils/errors';
import { CreateReviewInput, ModerateReviewInput } from '../validators/review.validator';
import { AuditService } from './audit.service';

function mapReview(row: ReviewRow) {
  return {
    id: row.id,
    customerName: row.customer_name,
    productId: row.product_id,
    productName: row.product_name ?? '',
    rating: row.rating,
    reviewText: row.review_text,
    isApproved: row.is_approved === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class ReviewService {
  constructor(
    private readonly reviewRepo: ReviewRepository,
    private readonly productRepo: ProductRepository,
    private readonly auditService: AuditService
  ) {}

  async listApprovedPublic(productId?: string) {
    const rows = await this.reviewRepo.listApprovedPublic(productId);
    return rows.map(mapReview);
  }

  async createPublic(input: CreateReviewInput) {
    const product = await this.productRepo.findById(input.productId);
    if (!product || product.is_available !== 1) {
      throw Errors.notFound('Product not found.');
    }

    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    await this.reviewRepo.createPublic({
      id,
      customerName: input.customerName,
      productId: input.productId,
      rating: input.rating,
      reviewText: input.reviewText,
      nowIso,
    });

    return {
      submitted: true,
      id,
      message: 'Thank you for your review. It will appear once approved by our atelier.',
    };
  }

  async listAdmin() {
    const rows = await this.reviewRepo.listAllAdmin();
    return rows.map(mapReview);
  }

  async moderate(id: string, input: ModerateReviewInput, adminId: string) {
    const current = await this.reviewRepo.findById(id);
    if (!current) {
      throw Errors.notFound('Review not found.');
    }

    const updated = await this.reviewRepo.setApproved(
      id,
      input.isApproved,
      new Date().toISOString()
    );
    if (!updated) throw Errors.internal();

    await this.auditService.log({
      adminId,
      actionType: 'REVIEW_MODERATED',
      resourceType: 'review',
      resourceId: id,
      metadata: { isApproved: input.isApproved },
    });

    return mapReview(updated);
  }
}
