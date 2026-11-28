import {
  CustomRequestRow,
  OrderRepository,
  OrderSummaryRow,
} from '../repositories/order.repository';
import { ProductRepository } from '../repositories/product.repository';
import { ShopSettingsRepository } from '../repositories/shopSettings.repository';
import { D1Database } from '../types/env';
import { Errors } from '../utils/errors';
import { buildPaginationMeta, PaginationParams } from '../utils/url';
import {
  CreateCustomRequestInput,
  CreateOrderInput,
  OrderStatus,
  TrackOrderInput,
  UpdateCustomRequestInput,
  UpdateOrderStatusInput,
  VerifyPaymentInput,
} from '../validators/order.validator';
import { AuditService } from './audit.service';
import { CouponService } from './coupon.service';
import { mapSettings } from './shopSettings.service';

const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  Pending: ['Confirmed', 'Preparing', 'Cancelled'],
  Confirmed: ['Preparing', 'Ready for Delivery', 'Cancelled'],
  Preparing: ['Ready for Delivery', 'Out for Delivery', 'Cancelled'],
  'Ready for Delivery': ['Out for Delivery', 'Delivered', 'Cancelled'],
  'Out for Delivery': ['Delivered', 'Cancelled'],
  Delivered: [],
  Cancelled: [],
};

function mapOrderSummary(row: OrderSummaryRow, includeInternal = true) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    deliveryAddress: row.delivery_address,
    district: row.district,
    area: row.area,
    deliveryDate: row.delivery_date,
    deliveryTime: row.delivery_time,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    couponCode: row.coupon_code,
    subtotalPaisa: row.subtotal,
    deliveryChargePaisa: row.delivery_charge,
    discountPaisa: row.discount,
    totalPaisa: row.total,
    orderNotes: row.order_notes,
    ...(includeInternal ? { internalNotes: row.internal_notes } : {}),
    orderStatus: row.order_status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapCustomRequest(row: CustomRequestRow) {
  return {
    id: row.id,
    customerName: row.customer_name,
    phone: row.phone,
    cakeType: row.cake_type,
    cakeSize: row.cake_size,
    flavour: row.flavour,
    eggType: row.egg_type,
    deliveryDate: row.delivery_date,
    deliveryAddress: row.delivery_address,
    referenceImageUrl: row.reference_image_url,
    specialInstructions: row.special_instructions,
    internalNotes: row.internal_notes ?? '',
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function generateOrderNumber(): string {
  const bytes = new Uint8Array(2);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `MC-${datePart}-${suffix}`;
}

export class OrderService {
  constructor(
    private readonly db: D1Database,
    private readonly orderRepo: OrderRepository,
    private readonly productRepo: ProductRepository,
    private readonly settingsRepo: ShopSettingsRepository,
    private readonly couponService: CouponService,
    private readonly auditService: AuditService
  ) {}

  async createPublicOrder(input: CreateOrderInput) {
    if (input.idempotencyKey) {
      const existing = await this.orderRepo.findByIdempotencyKey(input.idempotencyKey);
      if (existing) {
        const items = await this.orderRepo.listOrderItems(existing.id);
        return {
          order: mapOrderSummary(existing, false),
          items: items.map((item) => ({
            id: item.id,
            productId: item.product_id,
            productName: item.product_name_snapshot,
            productSlug: item.product_slug_snapshot,
            size: item.size,
            flavour: item.flavour,
            eggType: item.egg_type,
            unitPricePaisa: item.unit_price_paisa,
            quantity: item.quantity,
            lineTotalPaisa: item.line_total_paisa,
          })),
          deduplicated: true,
        };
      }
    }

    const settingsRow = await this.settingsRepo.getDefault();
    if (!settingsRow) {
      throw Errors.misconfigured('Shop settings are unavailable.');
    }
    const settings = mapSettings(settingsRow);
    if (!settings.deliveryAvailable) {
      throw Errors.badRequest(
        'Delivery ordering is currently paused by the patisserie.',
        'DELIVERY_PAUSED'
      );
    }

    if (
      (input.paymentMethod === 'Cash on Delivery' && !settings.paymentSettings.cashOnDelivery) ||
      (input.paymentMethod === 'Manual bKash' && !settings.paymentSettings.bkash) ||
      (input.paymentMethod === 'Manual Nagad' && !settings.paymentSettings.nagad)
    ) {
      throw Errors.badRequest(
        `${input.paymentMethod} is currently disabled at checkout.`,
        'PAYMENT_METHOD_DISABLED'
      );
    }

    // Server-authoritative item resolution & pricing
    let subtotalPaisa = 0;
    const resolvedItems: {
      id: string;
      productId: string;
      productName: string;
      productSlug: string;
      variantId: string | null;
      size: string;
      flavour: string;
      eggType: 'With Egg' | 'Eggless';
      unitPricePaisa: number;
      quantity: number;
      lineTotalPaisa: number;
    }[] = [];

    for (const item of input.items) {
      const product = await this.productRepo.findById(item.productId);
      if (!product || product.is_available !== 1) {
        throw Errors.badRequest(
          'One or more selected cakes are currently unavailable.',
          'PRODUCT_UNAVAILABLE'
        );
      }

      const productVariants = await this.productRepo.listVariantsForProduct(product.id, true);
      let matchedVariant = item.variantId
        ? productVariants.find((v) => v.id === item.variantId)
        : undefined;

      if (!matchedVariant) {
        matchedVariant = productVariants.find(
          (v) =>
            v.size === item.size &&
            v.flavour.toLowerCase() === item.flavour.toLowerCase() &&
            v.egg_type === item.eggType
        );
      }

      if (matchedVariant && matchedVariant.is_available !== 1) {
        throw Errors.badRequest(
          `Selected option for "${product.name}" is currently unavailable.`,
          'VARIANT_UNAVAILABLE'
        );
      }

      const additionalPrice = matchedVariant ? matchedVariant.additional_price : 0;
      const unitPricePaisa = product.base_price + additionalPrice;
      const lineTotalPaisa = unitPricePaisa * item.quantity;
      subtotalPaisa += lineTotalPaisa;

      resolvedItems.push({
        id: crypto.randomUUID(),
        productId: product.id,
        productName: product.name,
        productSlug: product.slug,
        variantId: matchedVariant ? matchedVariant.id : null,
        size: matchedVariant ? matchedVariant.size : item.size,
        flavour: matchedVariant ? matchedVariant.flavour : item.flavour,
        eggType: matchedVariant ? matchedVariant.egg_type : item.eggType,
        unitPricePaisa,
        quantity: item.quantity,
        lineTotalPaisa,
      });
    }

    if (subtotalPaisa < settings.minimumOrderPaisa) {
      const minBdt = Math.ceil(settings.minimumOrderPaisa / 100);
      throw Errors.badRequest(
        `Minimum order subtotal is ৳${minBdt.toLocaleString('en-US')}.`,
        'MINIMUM_ORDER_NOT_MET'
      );
    }

    let discountPaisa = 0;
    let appliedCouponCode: string | null = null;
    if (input.couponCode) {
      const couponResult = await this.couponService.validateAndCalculateDiscount(
        input.couponCode,
        subtotalPaisa
      );
      discountPaisa = couponResult.discountPaisa;
      appliedCouponCode = couponResult.coupon.code;
    }

    const isDhaka = input.district.toLowerCase().includes('dhaka');
    const baseDeliveryCharge = isDhaka
      ? settings.deliverySettings.insideDhakaFeePaisa
      : settings.deliverySettings.outsideDhakaFeePaisa;
    const deliveryChargePaisa =
      settings.deliverySettings.freeDeliveryThresholdPaisa > 0 &&
      subtotalPaisa >= settings.deliverySettings.freeDeliveryThresholdPaisa
        ? 0
        : baseDeliveryCharge;

    const totalPaisa = Math.max(0, subtotalPaisa - discountPaisa + deliveryChargePaisa);

    const existingCustomer = await this.db
      .prepare('SELECT id FROM customers WHERE phone = ?1 LIMIT 1')
      .bind(input.phone)
      .first<{ id: string }>();

    const customerId = existingCustomer?.id ?? crypto.randomUUID();
    const orderId = crypto.randomUUID();
    const orderNumber = generateOrderNumber();
    const nowIso = new Date().toISOString();
    const initialPaymentStatus =
      input.paymentMethod === 'Cash on Delivery' ? 'Unpaid' : 'Pending Verification';

    const statements = [];

    if (existingCustomer) {
      statements.push(
        this.db
          .prepare('UPDATE customers SET full_name = ?1, updated_at = ?2 WHERE id = ?3')
          .bind(input.fullName, nowIso, customerId)
      );
    } else {
      statements.push(
        this.db
          .prepare(
            `INSERT INTO customers (id, full_name, phone, email, created_at, updated_at)
             VALUES (?1, ?2, ?3, NULL, ?4, ?4)`
          )
          .bind(customerId, input.fullName, input.phone, nowIso)
      );
    }

    statements.push(
      this.db
        .prepare(
          `INSERT INTO orders (
             id, order_number, idempotency_key, customer_id,
             delivery_address, district, area, delivery_date, delivery_time,
             payment_method, payment_status, coupon_code,
             subtotal, delivery_charge, discount, total,
             order_notes, internal_notes, order_status, created_at, updated_at
           ) VALUES (
             ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9,
             ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, '', 'Pending', ?18, ?18
           )`
        )
        .bind(
          orderId,
          orderNumber,
          input.idempotencyKey ?? null,
          customerId,
          input.deliveryAddress,
          input.district,
          input.area,
          input.deliveryDate,
          input.deliveryTime,
          input.paymentMethod,
          initialPaymentStatus,
          appliedCouponCode,
          subtotalPaisa,
          deliveryChargePaisa,
          discountPaisa,
          totalPaisa,
          input.orderNotes,
          nowIso
        )
    );

    for (const item of resolvedItems) {
      statements.push(
        this.db
          .prepare(
            `INSERT INTO order_items (
               id, order_id, product_id, product_name_snapshot, product_slug_snapshot,
               variant_id, size, flavour, egg_type, unit_price_paisa, quantity, line_total_paisa, created_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`
          )
          .bind(
            item.id,
            orderId,
            item.productId,
            item.productName,
            item.productSlug,
            item.variantId,
            item.size,
            item.flavour,
            item.eggType,
            item.unitPricePaisa,
            item.quantity,
            item.lineTotalPaisa,
            nowIso
          )
      );
    }

    statements.push(
      this.db
        .prepare(
          `INSERT INTO order_status_history (
             id, order_id, previous_status, new_status, note, changed_by_admin_id, created_at
           ) VALUES (?1, ?2, NULL, 'Pending', ?3, NULL, ?4)`
        )
        .bind(crypto.randomUUID(), orderId, 'Order placed by customer.', nowIso)
    );

    statements.push(
      this.db
        .prepare(
          `INSERT INTO payment_transactions (
             id, order_id, payment_method, payment_status, transaction_reference,
             amount_paisa, verified_by_admin_id, verified_at, notes, created_at, updated_at
           ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, NULL, NULL, ?7, ?8, ?8)`
        )
        .bind(
          crypto.randomUUID(),
          orderId,
          input.paymentMethod,
          initialPaymentStatus,
          input.transactionReference,
          totalPaisa,
          input.paymentMethod === 'Cash on Delivery'
            ? 'Cash on Delivery selected.'
            : 'Awaiting admin verification of manual transaction ID.',
          nowIso
        )
    );

    await this.db.batch(statements);

    const createdOrder = await this.orderRepo.findOrderById(orderId);
    if (!createdOrder) throw Errors.internal();

    return {
      order: mapOrderSummary(createdOrder, false),
      items: resolvedItems.map((i) => ({
        id: i.id,
        productId: i.productId,
        productName: i.productName,
        productSlug: i.productSlug,
        size: i.size,
        flavour: i.flavour,
        eggType: i.eggType,
        unitPricePaisa: i.unitPricePaisa,
        quantity: i.quantity,
        lineTotalPaisa: i.lineTotalPaisa,
      })),
      deduplicated: false,
    };
  }

  async trackPublicOrder(input: TrackOrderInput) {
    const order = await this.orderRepo.findOrderByNumberAndPhone(
      input.orderNumber,
      input.phone
    );
    if (!order) {
      throw Errors.notFound('No matching order found for this order ID and phone number.');
    }

    const [items, history] = await Promise.all([
      this.orderRepo.listOrderItems(order.id),
      this.orderRepo.listOrderStatusHistory(order.id),
    ]);

    return {
      order: mapOrderSummary(order, false),
      items: items.map((item) => ({
        id: item.id,
        productName: item.product_name_snapshot,
        size: item.size,
        flavour: item.flavour,
        eggType: item.egg_type,
        unitPricePaisa: item.unit_price_paisa,
        quantity: item.quantity,
        lineTotalPaisa: item.line_total_paisa,
      })),
      statusHistory: history.map((h) => ({
        id: h.id,
        previousStatus: h.previous_status,
        newStatus: h.new_status,
        note: h.note,
        createdAt: h.created_at,
      })),
    };
  }

  async listOrders(filters?: {
    search?: string;
    status?: string;
    date?: string;
    limit?: number;
    offset?: number;
  }) {
    const rows = await this.orderRepo.listOrders(filters);
    return rows.map((row) => mapOrderSummary(row, true));
  }

  async listOrdersPaginated(
    filters?: { search?: string; status?: string; date?: string },
    pagination?: PaginationParams
  ) {
    const [orders, total] = await Promise.all([
      this.listOrders({
        ...filters,
        limit: pagination?.limit,
        offset: pagination?.offset,
      }),
      pagination ? this.orderRepo.countOrders(filters) : Promise.resolve(-1),
    ]);
    const resolvedTotal = total >= 0 ? total : orders.length;
    return {
      orders,
      pagination: buildPaginationMeta(resolvedTotal, pagination),
    };
  }

  async getAdminOrderDetails(orderId: string) {
    const order = await this.orderRepo.findOrderById(orderId);
    if (!order) {
      throw Errors.notFound('Order not found.');
    }

    const [items, statusHistory, paymentTransactions] = await Promise.all([
      this.orderRepo.listOrderItems(orderId),
      this.orderRepo.listOrderStatusHistory(orderId),
      this.orderRepo.listPaymentTransactions(orderId),
    ]);

    return {
      order: mapOrderSummary(order, true),
      items: items.map((item) => ({
        id: item.id,
        productId: item.product_id,
        productName: item.product_name_snapshot,
        productSlug: item.product_slug_snapshot,
        variantId: item.variant_id,
        size: item.size,
        flavour: item.flavour,
        eggType: item.egg_type,
        unitPricePaisa: item.unit_price_paisa,
        quantity: item.quantity,
        lineTotalPaisa: item.line_total_paisa,
      })),
      statusHistory: statusHistory.map((h) => ({
        id: h.id,
        previousStatus: h.previous_status,
        newStatus: h.new_status,
        note: h.note,
        changedByAdminId: h.changed_by_admin_id,
        createdAt: h.created_at,
      })),
      paymentTransactions: paymentTransactions.map((pt) => ({
        id: pt.id,
        paymentMethod: pt.payment_method,
        paymentStatus: pt.payment_status,
        transactionReference: pt.transaction_reference,
        amountPaisa: pt.amount_paisa,
        verifiedByAdminId: pt.verified_by_admin_id,
        verifiedAt: pt.verified_at,
        notes: pt.notes,
        createdAt: pt.created_at,
        updatedAt: pt.updated_at,
      })),
    };
  }

  async updateOrderStatus(
    orderId: string,
    input: UpdateOrderStatusInput,
    adminId: string
  ) {
    const current = await this.orderRepo.findOrderById(orderId);
    if (!current) {
      throw Errors.notFound('Order not found.');
    }

    const prevStatus = current.order_status as OrderStatus;
    const nextStatus = input.orderStatus;

    if (prevStatus !== nextStatus) {
      const allowedNext = ALLOWED_STATUS_TRANSITIONS[prevStatus] ?? [];
      if (!allowedNext.includes(nextStatus)) {
        throw Errors.conflict(
          `Cannot transition order from "${prevStatus}" to "${nextStatus}".`,
          'INVALID_ORDER_TRANSITION'
        );
      }
    }

    const nowIso = new Date().toISOString();
    const nextInternalNotes =
      input.internalNotes !== undefined ? input.internalNotes : current.internal_notes;

    const statements = [
      this.db
        .prepare(
          'UPDATE orders SET order_status = ?1, internal_notes = ?2, updated_at = ?3 WHERE id = ?4'
        )
        .bind(nextStatus, nextInternalNotes, nowIso, orderId),
    ];

    if (prevStatus !== nextStatus || (input.note && input.note.trim())) {
      statements.push(
        this.db
          .prepare(
            `INSERT INTO order_status_history (
               id, order_id, previous_status, new_status, note, changed_by_admin_id, created_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`
          )
          .bind(
            crypto.randomUUID(),
            orderId,
            prevStatus,
            nextStatus,
            input.note?.trim() || `Status updated to ${nextStatus}.`,
            adminId,
            nowIso
          )
      );
    }

    await this.db.batch(statements);

    await this.auditService.log({
      adminId,
      actionType: 'ORDER_STATUS_UPDATED',
      resourceType: 'order',
      resourceId: orderId,
      metadata: {
        orderNumber: current.order_number,
        previousStatus: prevStatus,
        newStatus: nextStatus,
      },
    });

    return this.getAdminOrderDetails(orderId);
  }

  async verifyOrderPayment(orderId: string, input: VerifyPaymentInput, adminId: string) {
    const current = await this.orderRepo.findOrderById(orderId);
    if (!current) {
      throw Errors.notFound('Order not found.');
    }

    const nowIso = new Date().toISOString();
    const existingTxs = await this.orderRepo.listPaymentTransactions(orderId);
    const latestTx = existingTxs[0];

    const txRef =
      input.transactionReference !== undefined
        ? input.transactionReference
        : latestTx?.transaction_reference ?? '';
    const notes = input.notes ?? '';
    const verifiedAt = input.paymentStatus === 'Paid' ? nowIso : null;

    const statements = [
      this.db
        .prepare('UPDATE orders SET payment_status = ?1, updated_at = ?2 WHERE id = ?3')
        .bind(input.paymentStatus, nowIso, orderId),
    ];

    if (latestTx) {
      statements.push(
        this.db
          .prepare(
            `UPDATE payment_transactions
             SET payment_status = ?1, transaction_reference = ?2,
                 verified_by_admin_id = ?3, verified_at = ?4, notes = ?5, updated_at = ?6
             WHERE id = ?7`
          )
          .bind(
            input.paymentStatus,
            txRef,
            adminId,
            verifiedAt,
            notes,
            nowIso,
            latestTx.id
          )
      );
    } else {
      statements.push(
        this.db
          .prepare(
            `INSERT INTO payment_transactions (
               id, order_id, payment_method, payment_status, transaction_reference,
               amount_paisa, verified_by_admin_id, verified_at, notes, created_at, updated_at
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?10)`
          )
          .bind(
            crypto.randomUUID(),
            orderId,
            current.payment_method,
            input.paymentStatus,
            txRef,
            current.total,
            adminId,
            verifiedAt,
            notes,
            nowIso
          )
      );
    }

    await this.db.batch(statements);

    await this.auditService.log({
      adminId,
      actionType: 'PAYMENT_VERIFIED',
      resourceType: 'order',
      resourceId: orderId,
      metadata: {
        orderNumber: current.order_number,
        paymentStatus: input.paymentStatus,
        transactionReference: txRef,
      },
    });

    return this.getAdminOrderDetails(orderId);
  }

  async createPublicCustomRequest(input: CreateCustomRequestInput) {
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT INTO custom_requests (
           id, customer_name, phone, cake_type, cake_size, flavour, egg_type,
           delivery_date, delivery_address, reference_image_url, special_instructions,
           internal_notes, status, created_at, updated_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, '', 'New', ?12, ?12)`
      )
      .bind(
        id,
        input.customerName,
        input.phone,
        input.cakeType,
        input.cakeSize,
        input.flavour,
        input.eggType,
        input.deliveryDate,
        input.deliveryAddress,
        input.referenceImageUrl,
        input.specialInstructions,
        nowIso
      )
      .run();

    const created = await this.orderRepo.findCustomRequestById(id);
    if (!created) throw Errors.internal();

    return {
      request: mapCustomRequest(created),
      message: 'Your bespoke cake inquiry has been received by our atelier.',
    };
  }

  async listCustomRequests() {
    const rows = await this.orderRepo.listCustomRequests(100);
    return Promise.all(
      rows.map(async (row) => {
        const notes = await this.orderRepo.listCustomRequestNotes(row.id);
        return {
          ...mapCustomRequest(row),
          notes: notes.map((n) => ({
            id: n.id,
            note: n.note,
            adminId: n.admin_id,
            createdAt: n.created_at,
          })),
        };
      })
    );
  }

  async updateCustomRequest(
    id: string,
    input: UpdateCustomRequestInput,
    adminId: string
  ) {
    const current = await this.orderRepo.findCustomRequestById(id);
    if (!current) {
      throw Errors.notFound('Custom cake request not found.');
    }

    const nowIso = new Date().toISOString();
    const nextInternalNotes =
      input.internalNotes !== undefined ? input.internalNotes : current.internal_notes;

    const statements = [
      this.db
        .prepare(
          'UPDATE custom_requests SET status = ?1, internal_notes = ?2, updated_at = ?3 WHERE id = ?4'
        )
        .bind(input.status, nextInternalNotes, nowIso, id),
    ];

    if (input.note && input.note.trim()) {
      statements.push(
        this.db
          .prepare(
            `INSERT INTO custom_request_notes (id, custom_request_id, admin_id, note, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5)`
          )
          .bind(crypto.randomUUID(), id, adminId, input.note.trim(), nowIso)
      );
    }

    await this.db.batch(statements);

    await this.auditService.log({
      adminId,
      actionType: 'CUSTOM_REQUEST_UPDATED',
      resourceType: 'custom_request',
      resourceId: id,
      metadata: { previousStatus: current.status, newStatus: input.status },
    });

    const updated = await this.orderRepo.findCustomRequestById(id);
    if (!updated) throw Errors.internal();
    const notes = await this.orderRepo.listCustomRequestNotes(id);

    return {
      ...mapCustomRequest(updated),
      notes: notes.map((n) => ({
        id: n.id,
        note: n.note,
        adminId: n.admin_id,
        createdAt: n.created_at,
      })),
    };
  }
}
