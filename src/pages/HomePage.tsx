import { useState } from 'react';
import {
  ArrowRight,
  CakeSlice,
  Heart,
  Instagram,
  Star,
  Truck,
  Wheat,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/common/ProductCard';
import { SafeImage } from '../components/common/SafeImage';
import { SeoHead } from '../components/common/SeoHead';
import { BRAND_CONFIG } from '../config/brand';
import { useStorefront } from '../context/StorefrontContext';
import { GALLERY_MEDIA, MEDIA_ASSETS } from '../data/media';
import { isValidEmail } from '../lib/format';
import { sanitizeLinkHref } from '../lib/storefront';

const TRUST_HIGHLIGHTS = [
  {
    icon: CakeSlice,
    title: 'Freshly Baked',
    detail: 'Prepared fresh to order in small daily batches.',
  },
  {
    icon: Wheat,
    title: 'Premium Ingredients',
    detail: 'Cultured butter, Belgian cocoa, and Madagascar vanilla.',
  },
  {
    icon: Heart,
    title: 'Made with Love',
    detail: 'Delicate hand-piped finishes crafted with care.',
  },
  {
    icon: Truck,
    title: 'Reliable Delivery',
    detail: 'Temperature-conscious doorstep delivery across Dhaka.',
  },
];

export function HomePage() {
  const { products, categories, banners, testimonials, shopSettings } = useStorefront();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<{
    type: 'idle' | 'error' | 'success';
    message: string;
  }>({ type: 'idle', message: '' });

  const activeBanner = banners[0] ?? null;
  const heroTitle = activeBanner?.title || shopSettings.tagline || 'Every Cake Tells a Sweet Story.';
  const heroSubtitle =
    activeBanner?.subtitle ||
    'Discover handcrafted cakes made with love, premium ingredients, and extraordinary attention to detail.';
  const heroImageUrl = activeBanner?.imageUrl || MEDIA_ASSETS.strawberryHero.url;
  const heroImageAlt = activeBanner?.title || MEDIA_ASSETS.strawberryHero.alt;
  const heroButtonText = activeBanner?.buttonText || 'Explore Our Cakes';
  const heroButtonHref = sanitizeLinkHref(activeBanner?.buttonLink, '/cakes');
  const isExternalHeroLink = /^https?:\/\//i.test(heroButtonHref);

  const bestsellerList = products.filter((p) => p.isBestseller);
  const bestsellers = (bestsellerList.length > 0 ? bestsellerList : products).slice(0, 6);
  const displayedReviews = testimonials.slice(0, 6);
  const showingDemoReviews = displayedReviews.every((t) => t.isDemo);
  const instagramUrl = sanitizeLinkHref(shopSettings.socialLinks.instagram, 'https://instagram.com');

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(newsletterEmail)) {
      setNewsletterStatus({
        type: 'error',
        message: 'Please enter a valid email address.',
      });
      return;
    }
    setNewsletterStatus({
      type: 'success',
      message: `Thank you for joining the ${shopSettings.shopName} patisserie journal.`,
    });
    setNewsletterEmail('');
  };

  const bakeryJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: shopSettings.shopName,
    description:
      shopSettings.brandDescription ||
      'Handcrafted celebration cakes, petite bento creations, and artisanal pastries baked fresh to order in Bangladesh.',
    url: typeof window !== 'undefined' ? window.location.origin : '',
    telephone: shopSettings.phone,
    email: shopSettings.email,
    priceRange: '৳৳',
    servesCuisine: 'French-inspired Patisserie & Celebration Cakes',
    address: {
      '@type': 'PostalAddress',
      streetAddress: shopSettings.address,
      addressLocality: shopSettings.district || 'Dhaka',
      addressCountry: 'BD',
    },
    sameAs: [shopSettings.socialLinks.instagram, shopSettings.socialLinks.facebook].filter(
      (u) => /^https?:\/\//i.test(u)
    ),
  };

  return (
    <div>
      <SeoHead
        title={`${shopSettings.shopName} — Luxury Artisanal Patisserie`}
        description="Discover handcrafted luxury cakes, Belgian chocolate classics, and Korean bento creations baked fresh to order across Bangladesh."
        ogImage={heroImageUrl}
        structuredData={bakeryJsonLd}
      />

      {/* C. Hero Section */}
      <section className="bg-[#FFF9F3] border-b border-[#EDE3DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
              <p className="text-xs uppercase tracking-[0.2em] text-[#8A7770]">
                Artisanal Patisserie · {shopSettings.district || 'Bangladesh'}
              </p>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-medium text-[#633D3D] leading-[1.12] tracking-tight text-balance">
                {heroTitle}
              </h1>

              <p className="font-bengali text-lg sm:text-xl text-[#633D3D]/90 leading-relaxed">
                {BRAND_CONFIG.bengaliSubtitle}
              </p>

              <p className="text-base text-[#8A7770] leading-relaxed max-w-lg">
                {heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                {isExternalHeroLink ? (
                  <a
                    href={heroButtonHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors whitespace-nowrap"
                  >
                    <span>{heroButtonText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                ) : (
                  <Link
                    to={heroButtonHref}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors whitespace-nowrap"
                  >
                    <span>{heroButtonText}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  to="/custom-cake"
                  className="inline-flex items-center justify-center px-6 py-3 bg-transparent border border-[#633D3D]/35 text-[#633D3D] text-sm font-medium rounded-md hover:border-[#633D3D] hover:bg-[#F7EFE8] transition-colors whitespace-nowrap"
                >
                  Create Your Cake
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2">
              <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC] shadow-[0_20px_50px_rgba(99,61,61,0.08)]">
                <SafeImage
                  src={heroImageUrl}
                  alt={heroImageAlt}
                  lazy={false}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* D. Trust Highlights */}
      <section className="bg-[#F7EFE8] border-b border-[#EDE3DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {TRUST_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-md bg-[#FFF9F3] border border-[#EDE3DC] flex items-center justify-center text-[#633D3D] shrink-0">
                    <Icon className="w-4 h-4 stroke-[1.75]" />
                  </div>
                  <div>
                    <h2 className="font-sans text-sm font-semibold text-[#292321]">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[#8A7770] leading-relaxed mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. Shop by Category */}
      <section className="py-16 lg:py-24 bg-[#FFF9F3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
                Curated Collections
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] text-balance">
                Shop by Category
              </h2>
            </div>
            <Link
              to="/categories"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#633D3D] hover:text-[#292321] transition-colors whitespace-nowrap"
            >
              <span>View All Categories</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/cakes?category=${category.slug}`}
                className="group bg-white border border-[#EDE3DC] rounded-lg overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(99,61,61,0.07)] flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#F7EFE8] overflow-hidden">
                  <SafeImage
                    src={category.image.url}
                    alt={category.image.alt}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <span className="text-xs text-[#8A7770] mb-1">
                    {category.itemCountLabel}
                  </span>
                  <h3 className="font-serif text-xl font-medium text-[#633D3D] group-hover:text-[#292321] transition-colors mb-1.5">
                    {category.name}
                  </h3>
                  <p className="text-sm text-[#8A7770] leading-relaxed mb-4 flex-1">
                    {category.description}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#633D3D]">
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* F. Bestselling Cakes */}
      <section className="py-16 lg:py-24 bg-[#F7EFE8]/70 border-y border-[#EDE3DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
                Atelier Signatures
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] text-balance">
                Bestselling Cakes
              </h2>
            </div>
            <Link
              to="/cakes"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#633D3D] hover:text-[#292321] transition-colors whitespace-nowrap"
            >
              <span>Browse Full Menu</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {bestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* G. Brand Story Section */}
      <section className="py-16 lg:py-24 bg-[#FFF9F3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
                <SafeImage
                  src={MEDIA_ASSETS.roseGarden.url}
                  alt={MEDIA_ASSETS.roseGarden.alt}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
                Our Patisserie Craft
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] leading-tight text-balance">
                Made with Passion, Baked with Love.
              </h2>
              <p className="text-base text-[#292321]/85 leading-relaxed">
                At {shopSettings.shopName}, every celebration begins in a quiet morning kitchen. We whip velvety cream to soft ribbons, simmer fresh fruit compotes, and balance sweetness so every slice feels light and memorable.
              </p>
              <p className="text-sm text-[#8A7770] leading-relaxed">
                Whether it is a petite bento box for two or a sculpted tiered centerpiece for an evening reception, each creation is finished by hand with patience and restraint.
              </p>
              <div className="pt-2">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[#633D3D] border-b border-[#C98F94] pb-1 hover:text-[#292321] transition-colors"
                >
                  <span>Read Our Story</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H. Custom Cake Banner */}
      <section className="py-16 lg:py-20 bg-[#633D3D] text-[#FFF9F3]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <p className="text-xs uppercase tracking-[0.18em] text-[#E8BFC2]">
                Bespoke Creations
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#FFF9F3] text-balance">
                Your Dream Cake, Made Just for You.
              </h2>
              <p className="text-base text-[#F7EFE8]/85 max-w-2xl leading-relaxed">
                Have something special in mind? Let us create a cake that matches your imagination.
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <Link
                to="/custom-cake"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 bg-[#FFF9F3] text-[#633D3D] text-sm font-semibold rounded-md hover:bg-[#F7EFE8] transition-colors whitespace-nowrap"
              >
                <span>Design Your Cake</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* I. Customer Testimonials */}
      <section className="py-16 lg:py-24 bg-[#FFF9F3] border-b border-[#EDE3DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
                Sweet Notes
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] text-balance">
                Shared Moments
              </h2>
            </div>
            {showingDemoReviews && (
              <p className="text-xs text-[#8A7770]">
                Curated customer highlights
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {displayedReviews.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-[#EDE3DC] rounded-lg p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-1" aria-label={`${item.rating} out of 5 stars`}>
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="w-4 h-4 fill-[#C98F94] text-[#C98F94]"
                      />
                    ))}
                  </div>
                  <p className="text-sm sm:text-base text-[#292321]/90 leading-relaxed">
                    “{item.reviewText}”
                  </p>
                </div>

                <div className="pt-4 border-t border-[#EDE3DC] flex items-center justify-between gap-2 text-xs text-[#8A7770]">
                  <span className="font-medium text-[#633D3D]">
                    {item.firstName} · {item.location}
                  </span>
                  {item.productName && (
                    <span className="truncate">{item.productName}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* J. Instagram Gallery */}
      <section className="py-16 lg:py-24 bg-[#F7EFE8]/60 border-b border-[#EDE3DC]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
                {BRAND_CONFIG.contactPlaceholders.instagramHandle}
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D]">
                A Little Sweet Inspiration
              </h2>
            </div>
            <a
              href={instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#633D3D] hover:text-[#292321] transition-colors whitespace-nowrap"
            >
              <Instagram className="w-4 h-4" />
              <span>Follow on Instagram</span>
            </a>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {GALLERY_MEDIA.map((media, index) => (
              <a
                key={`${media.id}-${index}`}
                href={instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="group relative aspect-square rounded-lg overflow-hidden bg-white border border-[#EDE3DC]"
              >
                <SafeImage
                  src={media.url}
                  alt={media.alt}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* K. Newsletter Section */}
      <section className="py-16 lg:py-20 bg-[#FFF9F3]">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
            Seasonal Menus & Tasting Notes
          </p>
          <h2 className="font-serif text-3xl font-medium text-[#633D3D] text-balance">
            Stay Close to Our Kitchen
          </h2>
          <p className="text-sm text-[#8A7770] leading-relaxed">
            Receive quiet updates on seasonal cake releases and festive pre-order windows.
          </p>

          <form
            onSubmit={handleNewsletterSubmit}
            noValidate
            className="flex flex-col sm:flex-row gap-3 pt-2 max-w-md mx-auto"
          >
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 px-4 py-3 bg-white border border-[#EDE3DC] rounded-md text-sm text-[#292321] placeholder:text-[#8A7770] focus:outline-none focus:border-[#633D3D]"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors whitespace-nowrap"
            >
              Subscribe
            </button>
          </form>

          {newsletterStatus.type !== 'idle' && (
            <p
              className={`text-xs ${
                newsletterStatus.type === 'error' ? 'text-[#633D3D] font-medium' : 'text-[#8A7770]'
              }`}
            >
              {newsletterStatus.message}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
