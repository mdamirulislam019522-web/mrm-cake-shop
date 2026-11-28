import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../components/common/SafeImage';
import { SeoHead } from '../components/common/SeoHead';
import { useCart } from '../context/CartContext';
import { useStorefront } from '../context/StorefrontContext';
import { useToast } from '../context/ToastContext';
import { formatBDT } from '../lib/format';
import { CakeSize } from '../types';

export function CartPage() {
  const {
    items,
    subtotal,
    updateQuantity,
    updateItemSize,
    removeFromCart,
  } = useCart();
  const { shopSettings } = useStorefront();
  const { showToast } = useToast();

  const freeThreshold = shopSettings.freeDeliveryThreshold;
  const deliveryCharge =
    subtotal === 0
      ? 0
      : freeThreshold > 0 && subtotal >= freeThreshold
      ? 0
      : shopSettings.deliveryInsideDhaka;
  const estimatedTotal = subtotal + deliveryCharge;

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title="Shopping Bag"
        description="Review your selected artisan cakes, weight options, and delivery estimates before checkout at Maison Cake."
        noIndex
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-1.5">
            Shopping Bag
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D]">
            Your Cake Selection
          </h1>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        {items.length === 0 ? (
          <div className="bg-white border border-[#EDE3DC] rounded-lg p-12 text-center max-w-xl mx-auto">
            <ShoppingBag className="w-10 h-10 text-[#C98F94] mx-auto mb-3 stroke-[1.5]" />
            <h2 className="font-serif text-2xl text-[#633D3D] mb-2">
              Your bag is currently empty
            </h2>
            <p className="text-sm text-[#8A7770] mb-6">
              Explore our freshly baked chocolate, strawberry, and petite bento cakes to begin your order.
            </p>
            <Link
              to="/cakes"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
            >
              <span>Continue Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => (
                <article
                  key={item.cartKey}
                  className="bg-white border border-[#EDE3DC] rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row gap-5"
                >
                  <Link
                    to={`/cake/${item.slug}`}
                    className="w-full sm:w-32 aspect-[4/3] rounded-md overflow-hidden bg-[#F7EFE8] shrink-0"
                  >
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <Link
                          to={`/cake/${item.slug}`}
                          className="font-serif text-lg font-medium text-[#633D3D] hover:text-[#292321]"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-[#8A7770] mt-0.5">
                          {item.flavour} · {item.eggOption}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeFromCart(item.cartKey);
                          showToast(`Removed ${item.name} from bag.`);
                        }}
                        aria-label={`Remove ${item.name}`}
                        className="p-1.5 text-[#8A7770] hover:text-[#633D3D] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#EDE3DC]">
                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor={`size-${item.cartKey}`}
                            className="text-xs text-[#8A7770]"
                          >
                            Weight
                          </label>
                          <select
                            id={`size-${item.cartKey}`}
                            value={item.size}
                            onChange={(e) =>
                              updateItemSize(item.cartKey, e.target.value as CakeSize)
                            }
                            className="px-2.5 py-1.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded text-xs font-medium text-[#292321] focus:outline-none focus:border-[#633D3D]"
                          >
                            {item.sizePricing.map((tier) => (
                              <option key={tier.size} value={tier.size}>
                                {tier.size} ({formatBDT(tier.price)})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="inline-flex items-center border border-[#EDE3DC] rounded bg-[#FFF9F3]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.cartKey, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 flex items-center justify-center text-[#633D3D] hover:bg-[#F7EFE8]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.cartKey, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="w-8 h-8 flex items-center justify-center text-[#633D3D] hover:bg-[#F7EFE8]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="text-right tabular-nums">
                        <p className="text-base font-semibold text-[#292321]">
                          {formatBDT(item.unitPrice * item.quantity)}
                        </p>
                        <p className="text-[11px] text-[#8A7770]">
                          {formatBDT(item.unitPrice)} each
                        </p>
                      </div>
                    </div>
                  </div>
                </article>
              ))}

              <div className="pt-2">
                <Link
                  to="/cakes"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#633D3D] hover:text-[#292321]"
                >
                  <span>← Continue Shopping</span>
                </Link>
              </div>
            </div>

            <aside className="lg:col-span-4 bg-white border border-[#EDE3DC] rounded-lg p-6 space-y-5 sticky top-24">
              <h2 className="font-serif text-xl font-medium text-[#633D3D] pb-3 border-b border-[#EDE3DC]">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-[#292321]">
                  <span>Subtotal</span>
                  <span className="font-medium tabular-nums">{formatBDT(subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#8A7770]">
                  <span>Estimated Delivery (Dhaka)</span>
                  <span className="tabular-nums">
                    {deliveryCharge === 0 ? 'Complimentary' : formatBDT(deliveryCharge)}
                  </span>
                </div>
                {freeThreshold > 0 && subtotal < freeThreshold && (
                  <p className="text-xs text-[#8A7770] bg-[#F7EFE8] p-2.5 rounded">
                    Add {formatBDT(freeThreshold - subtotal)} more for complimentary delivery.
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-[#EDE3DC] flex justify-between items-baseline">
                <span className="font-medium text-[#633D3D]">Estimated Total</span>
                <span className="text-xl font-semibold text-[#292321] tabular-nums">
                  {formatBDT(estimatedTotal)}
                </span>
              </div>

              <Link
                to="/checkout"
                className="w-full py-3.5 px-5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors flex items-center justify-center gap-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
