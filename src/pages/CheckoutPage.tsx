import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, Tag, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../components/common/SeoHead';
import { useCart } from '../context/CartContext';
import { useStorefront } from '../context/StorefrontContext';
import { validatePublicCoupon } from '../lib/api/coupons';
import { PaymentMethodType, submitPublicOrder } from '../lib/api/orders';
import { formatBDT, isValidBangladeshMobile } from '../lib/format';
import { paisaToBdt } from '../lib/storefront';

const DISTRICTS = ['Dhaka', 'Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Gazipur', 'Narayanganj'];
const DELIVERY_SLOTS = [
  '11:00 AM – 1:00 PM',
  '2:00 PM – 4:00 PM',
  '4:00 PM – 6:00 PM',
  '6:30 PM – 8:30 PM',
];

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mc_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { shopSettings } = useStorefront();

  const availablePaymentOptions = useMemo(() => {
    const opts: { method: PaymentMethodType; label: string; note: string }[] = [];
    if (shopSettings.paymentSettings.cashOnDelivery) {
      opts.push({
        method: 'Cash on Delivery',
        label: 'Cash on Delivery',
        note: 'Pay in cash when your cake arrives at your doorstep.',
      });
    }
    if (shopSettings.paymentSettings.bkash) {
      opts.push({
        method: 'Manual bKash',
        label: 'Manual bKash',
        note: 'Send payment via bKash and enter your Transaction ID for confirmation.',
      });
    }
    if (shopSettings.paymentSettings.nagad) {
      opts.push({
        method: 'Manual Nagad',
        label: 'Manual Nagad',
        note: 'Send payment via Nagad and enter your Transaction ID for confirmation.',
      });
    }
    if (opts.length === 0) {
      opts.push({
        method: 'Cash on Delivery',
        label: 'Cash on Delivery',
        note: 'Pay in cash upon delivery.',
      });
    }
    return opts;
  }, [shopSettings.paymentSettings]);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryTime, setDeliveryTime] = useState(DELIVERY_SLOTS[1]);
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>(
    availablePaymentOptions[0].method
  );
  const [transactionReference, setTransactionReference] = useState('');

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountBdt: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState('');

  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => createIdempotencyKey());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    customerName: string;
    phone: string;
    totalBdt: number;
    itemsCount: number;
    paymentMethod: string;
    paymentStatus: string;
  } | null>(null);

  useEffect(() => {
    if (!availablePaymentOptions.some((o) => o.method === paymentMethod)) {
      setPaymentMethod(availablePaymentOptions[0].method);
    }
  }, [availablePaymentOptions, paymentMethod]);

  // Reset idempotency key & revalidate/clear coupon if cart changes
  useEffect(() => {
    setIdempotencyKey(createIdempotencyKey());
    if (appliedCoupon) {
      validatePublicCoupon(appliedCoupon.code, subtotal * 100)
        .then((res) => {
          setAppliedCoupon({
            code: res.coupon.code,
            discountBdt: paisaToBdt(res.discountPaisa),
          });
        })
        .catch(() => {
          setAppliedCoupon(null);
          setCouponMessage('Coupon removed because cart subtotal changed.');
        });
    }
  }, [subtotal, items.length]);

  const minDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const freeThreshold = shopSettings.freeDeliveryThreshold;
  const deliveryFee =
    subtotal === 0
      ? 0
      : freeThreshold > 0 && subtotal >= freeThreshold
      ? 0
      : district === 'Dhaka'
      ? shopSettings.deliveryInsideDhaka
      : shopSettings.deliveryOutsideDhaka;

  const discountBdt = appliedCoupon?.discountBdt ?? 0;
  const totalAmount = Math.max(0, subtotal - discountBdt + deliveryFee);
  const belowMinimum =
    shopSettings.minimumOrderBdt > 0 && subtotal < shopSettings.minimumOrderBdt;

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    setCouponMessage('');
    if (!code) {
      setCouponMessage('Enter a promo code to apply.');
      return;
    }
    setCouponLoading(true);
    try {
      const res = await validatePublicCoupon(code, subtotal * 100);
      const disc = paisaToBdt(res.discountPaisa);
      setAppliedCoupon({ code: res.coupon.code, discountBdt: disc });
      setCouponMessage(`Applied ${res.coupon.code} (-${formatBDT(disc)}).`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMessage(err instanceof Error ? err.message : 'Coupon code is not valid.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (items.length === 0) return;

    const nextErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) nextErrors.fullName = 'Full name is required.';
    if (!isValidBangladeshMobile(mobile)) {
      nextErrors.mobile = 'Please enter a valid 11-digit Bangladesh mobile number.';
    }
    if (area.trim().length < 2) nextErrors.area = 'Please enter your delivery area.';
    if (fullAddress.trim().length < 8) {
      nextErrors.fullAddress = 'Please enter your house, road, and flat details.';
    }
    if (!deliveryDate) nextErrors.deliveryDate = 'Please select a delivery date.';
    if (
      (paymentMethod === 'Manual bKash' || paymentMethod === 'Manual Nagad') &&
      transactionReference.trim().length < 4
    ) {
      nextErrors.transactionReference = `Please enter your ${paymentMethod.replace('Manual ', '')} Transaction ID.`;
    }
    if (belowMinimum) {
      nextErrors.minimum = `Minimum order subtotal is ${formatBDT(shopSettings.minimumOrderBdt)}.`;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const response = await submitPublicOrder({
        fullName: fullName.trim(),
        phone: mobile.trim(),
        district,
        area: area.trim(),
        deliveryAddress: fullAddress.trim(),
        deliveryDate,
        deliveryTime,
        paymentMethod,
        transactionReference: transactionReference.trim(),
        couponCode: appliedCoupon?.code,
        orderNotes: orderNotes.trim(),
        idempotencyKey,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          size: item.size,
          flavour: item.flavour,
          eggType: item.eggOption,
          quantity: item.quantity,
        })),
      });

      const totalQty = response.items.reduce((acc, item) => acc + item.quantity, 0);
      setConfirmedOrder({
        orderNumber: response.order.orderNumber,
        customerName: response.order.customerName,
        phone: response.order.customerPhone,
        totalBdt: paisaToBdt(response.order.totalPaisa),
        itemsCount: totalQty,
        paymentMethod: response.order.paymentMethod,
        paymentStatus: response.order.paymentStatus,
      });
      clearCart();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not place your order. Please verify your items and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const cleanWhatsapp = shopSettings.whatsappNumber.replace(/[^\d]/g, '');
    const whatsappHref =
      cleanWhatsapp.length >= 10
        ? `https://wa.me/${cleanWhatsapp.startsWith('0') ? `88${cleanWhatsapp}` : cleanWhatsapp}?text=${encodeURIComponent(
            `Hello ${shopSettings.shopName}, I just placed order ${confirmedOrder.orderNumber} (Total ${formatBDT(confirmedOrder.totalBdt)}).`
          )}`
        : null;

    return (
      <div className="bg-[#FFF9F3] py-16">
        <SeoHead
          title="Order Confirmed"
          description="Your Maison Cake order confirmation and tracking reference."
          noIndex
        />
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-[#EDE3DC] rounded-lg p-8 sm:p-10 text-center space-y-5">
            <CheckCircle2 className="w-12 h-12 text-[#633D3D] mx-auto stroke-[1.5]" />
            <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
              Order Confirmed · {confirmedOrder.orderNumber}
            </p>
            <h1 className="font-serif text-3xl font-medium text-[#633D3D]">
              Thank You for Your Order, {confirmedOrder.customerName}
            </h1>
            <p className="text-sm text-[#8A7770] leading-relaxed">
              Your order for {confirmedOrder.itemsCount} item(s) totaling{' '}
              <strong className="text-[#292321] tabular-nums">
                {formatBDT(confirmedOrder.totalBdt)}
              </strong>{' '}
              via <strong>{confirmedOrder.paymentMethod}</strong> ({confirmedOrder.paymentStatus}) has been received by our patisserie.
            </p>
            <div className="p-4 bg-[#F7EFE8] border border-[#EDE3DC] rounded-md text-xs text-[#633D3D] space-y-1">
              <p>
                Save your Order ID <strong className="select-all">{confirmedOrder.orderNumber}</strong> and phone number{' '}
                <strong>{confirmedOrder.phone}</strong> to track preparation and delivery progress.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                to={`/track-order?orderNumber=${encodeURIComponent(confirmedOrder.orderNumber)}&phone=${encodeURIComponent(confirmedOrder.phone)}`}
                className="px-6 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
              >
                Track Your Order
              </Link>
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="px-6 py-2.5 border border-[#633D3D]/35 text-[#633D3D] text-sm font-medium rounded-md hover:bg-[#F7EFE8] transition-colors"
                >
                  Confirm on WhatsApp
                </a>
              )}
              <Link
                to="/cakes"
                className="px-6 py-2.5 border border-[#EDE3DC] text-[#633D3D] text-sm font-medium rounded-md hover:bg-[#F7EFE8] transition-colors"
              >
                Return to Menu
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FFF9F3]">
      <SeoHead
        title="Checkout"
        description="Complete delivery address, preferred delivery time slot, and payment details for your Maison Cake order."
        noIndex
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-1.5">
            Checkout
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D]">
            Delivery & Payment Details
          </h1>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        {!shopSettings.deliveryAvailable && (
          <div className="mb-8 p-4 bg-[#F7EFE8] border border-[#C98F94] rounded-lg flex items-start gap-3 text-xs sm:text-sm text-[#633D3D]">
            <Info className="w-4 h-4 text-[#633D3D] shrink-0 mt-0.5" />
            <p>
              <strong>Ordering Temporarily Paused:</strong> Online checkout is currently paused by the patisserie. Please reach us directly on {shopSettings.phone} or WhatsApp for assistance.
            </p>
          </div>
        )}

        {items.length === 0 ? (
          <div className="bg-white border border-[#EDE3DC] rounded-lg p-10 text-center">
            <h2 className="font-serif text-2xl text-[#633D3D] mb-2">
              Your bag is empty
            </h2>
            <p className="text-sm text-[#8A7770] mb-6">
              Add a cake to your shopping bag before proceeding to checkout.
            </p>
            <Link
              to="/cakes"
              className="inline-flex px-6 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
            >
              Browse Our Cakes
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 bg-white border border-[#EDE3DC] rounded-lg p-6 sm:p-8 space-y-6">
              <h2 className="font-serif text-xl font-medium text-[#633D3D] pb-3 border-b border-[#EDE3DC]">
                Recipient & Address
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="co-name" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="co-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Recipient full name"
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  />
                  {errors.fullName && <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="co-mobile" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    id="co-mobile"
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  />
                  {errors.mobile && <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.mobile}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="co-district" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    District
                  </label>
                  <select
                    id="co-district"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  >
                    {DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="co-area" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Area / Thana *
                  </label>
                  <input
                    id="co-area"
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder={
                      shopSettings.deliveryAreas.length > 0
                        ? `e.g. ${shopSettings.deliveryAreas.slice(0, 3).join(', ')}`
                        : 'e.g. Banani, Dhanmondi, Uttara'
                    }
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  />
                  {errors.area && <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.area}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="co-address" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Full Delivery Address *
                </label>
                <input
                  id="co-address"
                  type="text"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder="House / Building, Road No., Floor / Flat"
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                />
                {errors.fullAddress && <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.fullAddress}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="co-date" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Delivery Date *
                  </label>
                  <input
                    id="co-date"
                    type="date"
                    min={minDate}
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  />
                  {errors.deliveryDate && <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.deliveryDate}</p>}
                </div>

                <div>
                  <label htmlFor="co-slot" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Preferred Delivery Time
                  </label>
                  <select
                    id="co-slot"
                    value={deliveryTime}
                    onChange={(e) => setDeliveryTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  >
                    {DELIVERY_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="co-notes" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Order Notes & Cake Inscription (Optional)
                </label>
                <textarea
                  id="co-notes"
                  rows={3}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Message to write on the cake or delivery instructions..."
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                />
              </div>

              <div className="pt-2 space-y-3">
                <h3 className="font-serif text-lg font-medium text-[#633D3D]">
                  Payment Method
                </h3>
                <div className="space-y-2.5">
                  {availablePaymentOptions.map((opt) => {
                    const selected = paymentMethod === opt.method;
                    return (
                      <label
                        key={opt.method}
                        className={`flex items-start gap-3 p-3.5 rounded-md border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#F7EFE8] border-[#633D3D]'
                            : 'bg-[#FFF9F3] border-[#EDE3DC] hover:border-[#C98F94]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={opt.method}
                          checked={selected}
                          onChange={() => setPaymentMethod(opt.method)}
                          className="mt-1 accent-[#633D3D]"
                        />
                        <div>
                          <span className="text-sm font-medium text-[#292321] block">
                            {opt.label}
                          </span>
                          <span className="text-xs text-[#8A7770]">{opt.note}</span>
                        </div>
                      </label>
                    );
                  })}
                </div>

                {(paymentMethod === 'Manual bKash' || paymentMethod === 'Manual Nagad') && (
                  <div className="p-4 bg-[#F7EFE8] border border-[#EDE3DC] rounded-md space-y-3">
                    <p className="text-xs text-[#633D3D] leading-relaxed">
                      {shopSettings.paymentInstructions}
                    </p>
                    <div>
                      <label htmlFor="co-txref" className="block text-xs font-medium text-[#633D3D] mb-1">
                        {paymentMethod.replace('Manual ', '')} Transaction Reference ID *
                      </label>
                      <input
                        id="co-txref"
                        type="text"
                        value={transactionReference}
                        onChange={(e) => setTransactionReference(e.target.value)}
                        placeholder="e.g. BKASH9X7K21"
                        className="w-full px-3 py-2 bg-white border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                      />
                      {errors.transactionReference && (
                        <p className="mt-1 text-xs text-[#633D3D] font-medium">
                          {errors.transactionReference}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <aside className="lg:col-span-5 bg-white border border-[#EDE3DC] rounded-lg p-6 space-y-5 sticky top-24">
              <h2 className="font-serif text-xl font-medium text-[#633D3D] pb-3 border-b border-[#EDE3DC]">
                Order Summary
              </h2>

              <div className="divide-y divide-[#EDE3DC] max-h-72 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div key={item.cartKey} className="py-3 flex justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-[#292321] truncate">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="text-xs text-[#8A7770]">
                        {item.size} · {item.flavour} · {item.eggOption}
                      </p>
                    </div>
                    <span className="font-medium text-[#292321] tabular-nums shrink-0">
                      {formatBDT(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Coupon Input */}
              <div className="pt-3 border-t border-[#EDE3DC] space-y-2">
                <label htmlFor="co-coupon" className="block text-xs font-medium text-[#633D3D]">
                  Promo / Coupon Code
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between px-3 py-2 bg-[#F7EFE8] border border-[#EDE3DC] rounded-md text-xs text-[#633D3D]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Tag className="w-3.5 h-3.5" />
                      {appliedCoupon.code} (-{formatBDT(appliedCoupon.discountBdt)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                        setCouponMessage('');
                      }}
                      aria-label="Remove coupon"
                      className="text-[#8A7770] hover:text-[#292321]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      id="co-coupon"
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter code"
                      className="flex-1 px-3 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-xs uppercase focus:outline-none focus:border-[#633D3D]"
                    />
                    <button
                      type="button"
                      disabled={couponLoading}
                      onClick={() => void handleApplyCoupon()}
                      className="px-4 py-2 border border-[#633D3D] text-[#633D3D] text-xs font-medium rounded-md hover:bg-[#F7EFE8] transition-colors disabled:opacity-50"
                    >
                      {couponLoading ? 'Checking...' : 'Apply'}
                    </button>
                  </div>
                )}
                {couponMessage && (
                  <p className="text-xs text-[#8A7770]">{couponMessage}</p>
                )}
              </div>

              <div className="pt-3 border-t border-[#EDE3DC] space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#8A7770]">Subtotal</span>
                  <span className="font-medium tabular-nums">{formatBDT(subtotal)}</span>
                </div>
                {discountBdt > 0 && (
                  <div className="flex justify-between text-[#633D3D]">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span className="font-medium tabular-nums">-{formatBDT(discountBdt)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#8A7770]">Delivery ({district})</span>
                  <span className="tabular-nums">
                    {deliveryFee === 0 ? 'Complimentary' : formatBDT(deliveryFee)}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#EDE3DC] flex justify-between items-baseline">
                <span className="font-medium text-[#633D3D]">Total Amount</span>
                <span className="text-2xl font-semibold text-[#292321] tabular-nums">
                  {formatBDT(totalAmount)}
                </span>
              </div>

              {belowMinimum && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
                  Minimum order subtotal is {formatBDT(shopSettings.minimumOrderBdt)}.
                </p>
              )}

              {submitError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting || !shopSettings.deliveryAvailable || belowMinimum}
                className="w-full py-3.5 px-6 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Placing Order...' : 'Place Order'}
              </button>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
}
