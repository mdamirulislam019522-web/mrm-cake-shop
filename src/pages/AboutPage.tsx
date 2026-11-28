import { Link } from 'react-router-dom';
import { SafeImage } from '../components/common/SafeImage';
import { SeoHead } from '../components/common/SeoHead';
import { useStorefront } from '../context/StorefrontContext';
import { MEDIA_ASSETS } from '../data/media';

export function AboutPage() {
  const { shopSettings } = useStorefront();

  return (
    <div className="bg-[#FFF9F3]">
      <SeoHead
        title={`About ${shopSettings.shopName}`}
        description={`Learn about ${shopSettings.shopName}, our small-batch French-inspired patisserie techniques, Belgian cocoa pantry, and fresh-to-order baking in ${shopSettings.district || 'Dhaka'}.`}
        ogImage={MEDIA_ASSETS.roseGarden.url}
      />

      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
            Our Atelier
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#633D3D] max-w-3xl leading-tight text-balance">
            Every Cake Tells a Sweet Story.
          </h1>
          <p className="text-sm sm:text-base text-[#8A7770] max-w-2xl mt-4 leading-relaxed">
            {shopSettings.shopName} is an artisanal cake boutique dedicated to thoughtful flavours, quiet luxury styling, and celebratory moments across Bangladesh.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-20">
        {/* Our Story */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
              <SafeImage
                src={MEDIA_ASSETS.roseGarden.url}
                alt={MEDIA_ASSETS.roseGarden.alt}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
              01. Our Story
            </p>
            <h2 className="font-serif text-3xl font-medium text-[#633D3D]">
              Crafted for Intimate & Grand Celebrations
            </h2>
            <p className="text-sm sm:text-base text-[#292321]/85 leading-relaxed">
              Born from a desire to bring timeless patisserie aesthetics to everyday milestones, {shopSettings.shopName} approaches cake-making with warmth and patience. Rather than mass-producing frosted sponges, we prepare each celebration cake to order so every gathering feels personal.
            </p>
            <p className="text-sm text-[#8A7770] leading-relaxed">
              From our {shopSettings.district || 'Dhaka'} kitchen, our pastry chefs bake in small morning and afternoon batches, pairing airy sponge textures with delicate buttercream and seasonal botanical accents.
            </p>
          </div>
        </div>

        {/* Our Philosophy & Ingredients */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <article className="bg-white border border-[#EDE3DC] rounded-lg p-8 space-y-3">
            <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
              02. Our Philosophy
            </p>
            <h3 className="font-serif text-2xl font-medium text-[#633D3D]">
              Balance Over Excess
            </h3>
            <p className="text-sm text-[#292321]/85 leading-relaxed">
              A memorable dessert never relies on overwhelming sugar. We focus on airy sponge crumb, silky cream emulsions, and natural aromatics so guests linger over the last bite as happily as the first.
            </p>
          </article>

          <article className="bg-white border border-[#EDE3DC] rounded-lg p-8 space-y-3">
            <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
              03. Our Ingredients
            </p>
            <h3 className="font-serif text-2xl font-medium text-[#633D3D]">
              Thoughtfully Selected Pantry
            </h3>
            <p className="text-sm text-[#292321]/85 leading-relaxed">
              Every recipe starts with dependable baking staples — Belgian dark couverture, cultured butter, aromatic Madagascar vanilla, and seasonal fruit compotes prepared fresh in our studio kitchen.
            </p>
          </article>
        </div>

        {/* Our Commitment */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4 order-2 lg:order-1">
            <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
              04. Our Commitment
            </p>
            <h2 className="font-serif text-3xl font-medium text-[#633D3D]">
              Baked Fresh, Delivered with Care
            </h2>
            <p className="text-sm sm:text-base text-[#292321]/85 leading-relaxed">
              From gentle pastel bento boxes to structured wedding tiers, our promise is straightforward: attentive communication, careful packaging, and dependable delivery for the moments that matter to you.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                to="/cakes"
                className="px-6 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
              >
                Explore Our Cakes
              </Link>
              <Link
                to="/custom-cake"
                className="px-6 py-3 border border-[#EDE3DC] text-[#633D3D] text-sm font-medium rounded-md hover:bg-[#F7EFE8] transition-colors"
              >
                Request Custom Design
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2">
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F7EFE8] border border-[#EDE3DC]">
              <SafeImage
                src={MEDIA_ASSETS.cupcakesAtelier.url}
                alt={MEDIA_ASSETS.cupcakesAtelier.alt}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
