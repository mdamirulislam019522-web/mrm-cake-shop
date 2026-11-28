import { useEffect, useState } from 'react';
import { Check, ChevronRight, Minus, Plus, ShieldCheck, Star, Truck } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ProductCard } from '../components/common/ProductCard';
import { SafeImage } from '../components/common/SafeImage';
import { SeoHead } from '../components/common/SeoHead';
import { useCart } from '../context/CartContext';
import { useStorefront } from '../context/StorefrontContext';
import { useToast } from '../context/ToastContext';
import { fetchPublicProductBySlug } from '../lib/api/products';
import { fetchPublicReviews, submitPublicReview } from '../lib/api/reviews';
import { formatBDT } from '../lib/format';
import { mapApiProductToProduct, resolveVariantForSelection } from '../lib/storefront';
import { CakeSize, EggOption, Product, ProductReviewInfo } from '../types';

export function ProductDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { products, shopSettings, isLiveCatalog, loading: storefrontLoading } = useStorefront();
  const { showToast } = useToast();

  const contextProduct = slug ? products.find((p) => p.slug === slug) : undefined;
  const [liveProduct, setLiveProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<ProductReviewInfo[]>([]);
  const [loadingProduct, setLoadingProduct] = useState(false);

  const product = liveProduct ?? contextProduct;

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<CakeSize>('1 lb');
  const [selectedFlavour, setSelectedFlavour] = useState('');
  const [selectedEggOption, setSelectedEggOption] = useState<EggOption>('With Egg');
  const [quantity, setQuantity] = useState(1);

  // Review submission form
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
  }>({ type: 'idle', message: '' });

  useEffect(() => {
    if (!slug) return;
    if (!storefrontLoading && !isLiveCatalog && contextProduct) {
      setLiveProduct(null);
      setReviews(contextProduct.reviews ?? []);
      setLoadingProduct(false);
      return;
    }

    let cancelled = false;
    setLiveProduct(null);
    setLoadingProduct(true);

    fetchPublicProductBySlug(slug)
      .then((dto) => {
        if (cancelled) return;
        const mapped = mapApiProductToProduct(dto);
        setLiveProduct(mapped);
        setReviews(mapped.reviews ?? []);
      })
      .catch(() => {
        if (cancelled) return;
        setReviews(contextProduct?.reviews ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoadingProduct(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, storefrontLoading, isLiveCatalog]);

  useEffect(() => {
    if (!product) return;
    setSelectedImageIdx(0);
    const defaultTier =
      product.sizePricing.find((t) => t.price === product.basePrice) ??
      product.sizePricing[0];
    setSelectedSize(defaultTier.size);
    setSelectedFlavour(product.flavours[0] ?? '');
    setSelectedEggOption(product.eggOptions[0] ?? 'With Egg');
    setQuantity(1);
    setReviewFeedback({ type: 'idle', message: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (product.reviews) {
      setReviews(product.reviews);
    } else if (isLiveCatalog) {
      fetchPublicReviews(product.id)
        .then((rows) => {
          setReviews(
            rows.map((r) => ({
              id: r.id,
              customerName: r.customerName,
              rating: r.rating,
              reviewText: r.reviewText,
              createdAt: r.createdAt,
            }))
          );
        })
        .catch(() => {
          // Keep empty when offline or static demo product
        });
    }
  }, [product?.id, isLiveCatalog]);

  if (!product && !loadingProduct) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center">
        <SeoHead
          title="Cake Not Found"
          description="The requested cake is currently unavailable in our patisserie catalog."
          noIndex
        />
        <h1 className="font-serif text-3xl text-[#633D3D] mb-3">Cake Not Found</h1>
        <p className="text-sm text-[#8A7770] mb-6">
          The cake you are looking for is unavailable or has moved.
        </p>
        <Link
          to="/cakes"
          className="inline-flex px-6 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
        >
          Return to Our Cakes
        </Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20 text-center text-sm text-[#8A7770]">
        Loading cake details...
      </div>
    );
  }

  const activeTier =
    product.sizePricing.find((tier) => tier.size === selectedSize) ??
    product.sizePricing[0];

  const resolvedPrice = resolveVariantForSelection(
    product,
    activeTier.size,
    selectedFlavour,
    selectedEggOption
  ).unitPrice;

  const relatedProducts = products
    .filter(
      (p) => p.id !== product.id && (p.categorySlug === product.categorySlug || p.isBestseller)
    )
    .slice(0, 3);

  const handleAddToCart = () => {
    if (!product.inStock) return;
    addToCart({
      product,
      size: activeTier.size,
      flavour: selectedFlavour,
      eggOption: selectedEggOption,
      quantity,
    });
    showToast(`Added ${product.name} (${activeTier.size}) to your bag.`);
  };

  const handleBuyNow = () => {
    if (!product.inStock) return;
    addToCart({
      product,
      size: activeTier.size,
      flavour: selectedFlavour,
      eggOption: selectedEggOption,
      quantity,
    });
    navigate('/checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reviewName.trim().length < 2) {
      setReviewFeedback({ type: 'error', message: 'Please enter your name.' });
      return;
    }
    if (reviewText.trim().length < 8) {
      setReviewFeedback({
        type: 'error',
        message: 'Please share a few words (at least 8 characters) about this cake.',
      });
      return;
    }

    setReviewSubmitting(true);
    setReviewFeedback({ type: 'idle', message: '' });
    try {
      const res = await submitPublicReview({
        customerName: reviewName.trim(),
        productId: product.id,
        rating: reviewRating,
        reviewText: reviewText.trim(),
      });
      setReviewFeedback({
        type: 'success',
        message:
          res.message || 'Thank you! Your review has been submitted for approval.',
      });
      setReviewName('');
      setReviewRating(5);
      setReviewText('');
    } catch (err) {
      setReviewFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to submit review right now. Please try again later.',
      });
    } finally {
      setReviewSubmitting(false);
    }
  };

  const averageRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
      : null;

  const productJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.shortDescription || product.description,
    image: product.images.map((img) =>
      img.url.startsWith('http') || typeof window === 'undefined'
        ? img.url
        : `${window.location.origin}${img.url}`
    ),
    brand: {
      '@type': 'Brand',
      name: shopSettings.shopName,
    },
    category: product.categoryName,
    offers: {
      '@type': 'Offer',
      priceCurrency: 'BDT',
      price: resolvedPrice,
      availability: product.inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      url: typeof window !== 'undefined' ? window.location.href : '',
    },
    ...(averageRating !== null && reviews.length > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: averageRating,
            reviewCount: reviews.length,
          },
        }
      : {}),
  };

  const seoDescription = (
    product.shortDescription ||
    `${product.name} by ${shopSettings.shopName} — handcrafted in ${product.categoryName} starting from ${formatBDT(product.basePrice)}.`
  ).slice(0, 160);

  return (
    <div className="bg-[#FFF9F3]">
      <SeoHead
        title={product.name}
        description={seoDescription}
        ogImage={product.images[0]?.url}
        ogType="product"
        structuredData={productJsonLd}
      />
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#8A7770] mb-8">
          <Link to="/" className="hover:text-[#633D3D]">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/cakes" className="hover:text-[#633D3D]">
            Our Cakes
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#633D3D] font-medium truncate">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
              <SafeImage
                src={product.images[selectedImageIdx]?.url ?? ''}
                alt={product.images[selectedImageIdx]?.alt ?? product.name}
                lazy={false}
                className="w-full h-full object-cover"
              />
            </div>

            {product.images.length > 1 && (
              <div className="grid grid-cols-3 gap-3">
                {product.images.map((img, idx) => (
                  <button
                    key={`${img.id}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View image ${idx + 1} of ${product.name}`}
                    className={`aspect-[4/3] rounded-md overflow-hidden border transition-all ${
                      selectedImageIdx === idx
                        ? 'border-[#633D3D] ring-1 ring-[#633D3D]'
                        : 'border-[#EDE3DC] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={img.url}
                      alt={img.alt}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Purchase Module */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#8A7770] mb-2">
                <span>{product.categoryName}</span>
                {product.isBestseller && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#633D3D] font-medium">Atelier Bestseller</span>
                  </>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] mb-3">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-3 tabular-nums">
                <span className="text-2xl sm:text-3xl font-semibold text-[#292321]">
                  {formatBDT(resolvedPrice)}
                </span>
                {activeTier.originalPrice && activeTier.originalPrice > resolvedPrice && (
                  <span className="text-base text-[#8A7770] line-through">
                    {formatBDT(activeTier.originalPrice)}
                  </span>
                )}
                <span className="text-xs text-[#8A7770]">
                  ({activeTier.size} · {activeTier.servings})
                </span>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#292321]/85 leading-relaxed">
              {product.description}
            </p>

            {/* Size Selector */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-[#633D3D]">Select Weight</span>
                <span className="text-xs text-[#8A7770]">{activeTier.servings}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {product.sizePricing.map((tier) => {
                  const active = tier.size === activeTier.size;
                  const tierPrice = resolveVariantForSelection(
                    product,
                    tier.size,
                    selectedFlavour,
                    selectedEggOption
                  ).unitPrice;
                  return (
                    <button
                      key={tier.size}
                      type="button"
                      onClick={() => setSelectedSize(tier.size)}
                      className={`py-2.5 px-3 rounded-md border text-left transition-all ${
                        active
                          ? 'bg-[#633D3D] border-[#633D3D] text-[#FFF9F3]'
                          : 'bg-white border-[#EDE3DC] text-[#292321] hover:border-[#C98F94]'
                      }`}
                    >
                      <div className="text-sm font-medium">{tier.size}</div>
                      <div
                        className={`text-xs tabular-nums ${
                          active ? 'text-[#E8BFC2]' : 'text-[#8A7770]'
                        }`}
                      >
                        {formatBDT(tierPrice)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flavour Selector */}
            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-[#633D3D]">
                Select Flavour
              </span>
              <div className="flex flex-wrap gap-2">
                {product.flavours.map((flavour) => {
                  const active = flavour === selectedFlavour;
                  return (
                    <button
                      key={flavour}
                      type="button"
                      onClick={() => setSelectedFlavour(flavour)}
                      className={`px-3.5 py-2 rounded-md border text-sm transition-colors ${
                        active
                          ? 'bg-[#F7EFE8] border-[#633D3D] text-[#633D3D] font-medium'
                          : 'bg-white border-[#EDE3DC] text-[#292321] hover:border-[#C98F94]'
                      }`}
                    >
                      {flavour}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Egg / Eggless Selector */}
            <div className="space-y-2.5">
              <span className="block text-sm font-medium text-[#633D3D]">
                Dietary Preference
              </span>
              <div className="inline-flex p-1 bg-[#F7EFE8] border border-[#EDE3DC] rounded-md gap-1">
                {product.eggOptions.map((option) => {
                  const active = option === selectedEggOption;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSelectedEggOption(option)}
                      className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                        active
                          ? 'bg-white text-[#633D3D] shadow-xs'
                          : 'text-[#8A7770] hover:text-[#292321]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity & Availability */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-[#633D3D]">Quantity</span>
                <div className="inline-flex items-center border border-[#EDE3DC] rounded-md bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#633D3D] hover:bg-[#F7EFE8]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="Increase quantity"
                    className="w-10 h-10 flex items-center justify-center text-[#633D3D] hover:bg-[#F7EFE8]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#633D3D]">
                <Check className="w-4 h-4 text-[#C98F94]" />
                <span>
                  {product.inStock
                    ? `Freshly baked to order · ${product.leadTimeHours}h notice`
                    : 'Currently unavailable'}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleAddToCart}
                className="py-3.5 px-6 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add to Bag · {formatBDT(resolvedPrice * quantity)}
              </button>
              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleBuyNow}
                className="py-3.5 px-6 bg-[#F7EFE8] border border-[#633D3D]/35 text-[#633D3D] text-sm font-medium rounded-md hover:bg-[#E8BFC2]/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Buy Now
              </button>
            </div>

            {/* Delivery & Details */}
            <div className="pt-6 border-t border-[#EDE3DC] space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Truck className="w-4 h-4 text-[#C98F94] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#633D3D]">Delivery Information</p>
                  <p className="text-xs text-[#8A7770] leading-relaxed mt-0.5">
                    Chilled delivery across Dhaka ({formatBDT(shopSettings.deliveryInsideDhaka)}) and selected districts ({formatBDT(shopSettings.deliveryOutsideDhaka)}).{' '}
                    {shopSettings.freeDeliveryThreshold > 0 &&
                      `Complimentary delivery on orders over ${formatBDT(shopSettings.freeDeliveryThreshold)}.`}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-[#C98F94] shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-[#633D3D]">Ingredients & Care</p>
                  <p className="text-xs text-[#8A7770] leading-relaxed mt-0.5">
                    {product.ingredientsSummary} Keep refrigerated and bring to cool room temperature 20 minutes before slicing.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews & Submission */}
        <section className="mt-16 pt-12 border-t border-[#EDE3DC]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-5">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-1">
                  Tasting Notes
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
                  Customer Reviews ({reviews.length})
                </h2>
              </div>

              {reviews.length === 0 ? (
                <div className="bg-white border border-[#EDE3DC] rounded-lg p-6 text-sm text-[#8A7770]">
                  No published reviews for this cake yet. Be the first to share your experience after your celebration.
                </div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="bg-white border border-[#EDE3DC] rounded-lg p-5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1" aria-label={`${rev.rating} out of 5 stars`}>
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-[#C98F94] text-[#C98F94]" />
                          ))}
                        </div>
                        <span className="text-[11px] text-[#8A7770]">
                          {rev.createdAt.slice(0, 10)}
                        </span>
                      </div>
                      <p className="text-sm text-[#292321]/90 leading-relaxed">
                        “{rev.reviewText}”
                      </p>
                      <p className="text-xs font-medium text-[#633D3D]">
                        — {rev.customerName}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <form
                onSubmit={handleReviewSubmit}
                noValidate
                className="bg-white border border-[#EDE3DC] rounded-lg p-6 space-y-4"
              >
                <h3 className="font-serif text-xl font-medium text-[#633D3D]">
                  Share Your Review
                </h3>
                <p className="text-xs text-[#8A7770]">
                  Approved reviews appear publicly on this page.
                </p>

                <div>
                  <label htmlFor="rev-name" className="block text-xs font-medium text-[#633D3D] mb-1">
                    Your Name *
                  </label>
                  <input
                    id="rev-name"
                    type="text"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="First name or full name"
                    className="w-full px-3 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#633D3D] mb-1.5">
                    Rating
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                        className="p-1"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating
                              ? 'fill-[#C98F94] text-[#C98F94]'
                              : 'text-[#EDE3DC]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="rev-text" className="block text-xs font-medium text-[#633D3D] mb-1">
                    Your Review *
                  </label>
                  <textarea
                    id="rev-text"
                    rows={3}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="How did it taste and look for your occasion?"
                    className="w-full px-3 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  />
                </div>

                {reviewFeedback.type !== 'idle' && (
                  <p
                    className={`text-xs ${
                      reviewFeedback.type === 'error'
                        ? 'text-red-700 font-medium'
                        : 'text-[#633D3D] bg-[#F7EFE8] p-2.5 rounded'
                    }`}
                  >
                    {reviewFeedback.message}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="w-full py-2.5 px-5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors disabled:opacity-50"
                >
                  {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Related Products */}
        <section className="mt-16 pt-14 border-t border-[#EDE3DC]">
          <div className="flex items-end justify-between mb-8">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
              You May Also Enjoy
            </h2>
            <Link
              to="/cakes"
              className="text-sm font-medium text-[#633D3D] hover:text-[#292321]"
            >
              View All
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
