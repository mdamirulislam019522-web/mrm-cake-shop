import { CouponRepository, CouponRow } from '../repositories/coupon.repository';
import { Errors } from '../utils/errors';
import { CouponInput } from '../validators/coupon.validator';
import { AuditService } from './audit.service';

function mapCoupon(row: CouponRow) {
  return {
    id: row.id,
    code: row.code,
    discountType: row.discount_type,
    discountValue: row.discount_value,
    minimumOrderPaisa: row.minimum_order,
    isActive: row.is_active === 1,
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class CouponService {
  constructor(
    private readonly couponRepo: CouponRepository,
    private readonly auditService: AuditService
  ) {}

  async listAdmin() {
    const rows = await this.couponRepo.listAll();
    return rows.map(mapCoupon);
  }

  async create(input: CouponInput, adminId: string) {
    const existing = await this.couponRepo.findByCode(input.code);
    if (existing) {
      throw Errors.conflict('A coupon with this code already exists.', 'DUPLICATE_COUPON');
    }
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const created = await this.couponRepo.create({
      id,
      code: input.code,
      discountType: input.discountType,
      discountValue: input.discountValue,
      minimumOrder: input.minimumOrderPaisa,
      isActive: input.isActive,
      startsAt: input.startsAt,
      expiresAt: input.expiresAt,
      nowIso,
    });
    if (!created) throw Errors.internal();

    await this.auditService.log({
      adminId,
      actionType: 'COUPON_CREATED',
      resourceType: 'coupon',
      resourceId: created.id,
      metadata: { code: created.code },
    });

    return mapCoupon(created);
  }

  async update(id: string, input: CouponInput, adminId: string) {
    const current = await this.couponRepo.findById(id);
    if (!current) {
      throw Errors.notFound('Coupon not found.');
    }
    const duplicate = await this.couponRepo.findByCode(input.code);
    if (duplicate && duplicate.id !== id) {
      throw Errors.conflict('Another coupon already uses this code.', 'DUPLICATE_COUPON');
    }

    const updated = await this.couponRepo.update(id, {
      code: input.code,
      discountType: input.discountType,
      discountValue: input.discountValue,
      minimumOrder: input.minimumOrderPaisa,
      isActive: input.isActive,
      startsAt: input.startsAt,
      expiresAt: input.expiresAt,
      nowIso: new Date().toISOString(),
    });
    if (!updated) throw Errors.internal();

    await this.auditService.log({
      adminId,
      actionType: 'COUPON_UPDATED',
      resourceType: 'coupon',
      resourceId: updated.id,
      metadata: { code: updated.code, isActive: input.isActive },
    });

    return mapCoupon(updated);
  }

  async delete(id: string, adminId: string) {
    const current = await this.couponRepo.findById(id);
    if (!current) {
      throw Errors.notFound('Coupon not found.');
    }
    await this.couponRepo.deleteById(id);
    await this.auditService.log({
      adminId,
      actionType: 'COUPON_DELETED',
      resourceType: 'coupon',
      resourceId: id,
      metadata: { code: current.code },
    });
    return { deleted: true, id };
  }

  async validateAndCalculateDiscount(code: string, subtotalPaisa: number) {
    const coupon = await this.couponRepo.findByCode(code);
    if (!coupon || coupon.is_active !== 1) {
      throw Errors.badRequest('Invalid or inactive coupon code.', 'INVALID_COUPON');
    }

    const nowMs = Date.now();
    if (coupon.starts_at && Date.parse(coupon.starts_at) > nowMs) {
      throw Errors.badRequest('This coupon is not active yet.', 'COUPON_NOT_STARTED');
    }
    if (coupon.expires_at && Date.parse(coupon.expires_at) < nowMs) {
      throw Errors.badRequest('This coupon has expired.', 'COUPON_EXPIRED');
    }
    if (subtotalPaisa < coupon.minimum_order) {
      const minBdt = Math.ceil(coupon.minimum_order / 100);
      throw Errors.badRequest(
        `Minimum order of ৳${minBdt.toLocaleString('en-US')} required for this coupon.`,
        'COUPON_MINIMUM_NOT_MET'
      );
    }

    let discountPaisa =
      coupon.discount_type === 'percentage'
        ? Math.floor((subtotalPaisa * coupon.discount_value) / 100)
        : coupon.discount_value;

    discountPaisa = Math.max(0, Math.min(discountPaisa, subtotalPaisa));

    return {
      coupon: mapCoupon(coupon),
      discountPaisa,
    };
  }
}
