import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../components/common/SafeImage';
import { SeoHead } from '../components/common/SeoHead';
import { useStorefront } from '../context/StorefrontContext';

export function CategoriesPage() {
  const { categories } = useStorefront();

  return (
    <div className="bg-[#FFF9F3]">
      <SeoHead
        title="Cake Categories"
        description="Explore Maison Cake patisserie collections including signature birthday cakes, Korean bento boxes, wedding tiers, and artisanal cupcakes."
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
            Collections
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] mb-2">
            Cake Categories
          </h1>
          <p className="text-sm sm:text-base text-[#8A7770] max-w-2xl">
            From intimate Korean bento gifts to multi-tier wedding centerpieces, select a collection to explore flavours and sizes.
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {categories.map((category) => (
            <article
              key={category.id}
              className="group bg-white border border-[#EDE3DC] rounded-lg overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(99,61,61,0.08)]"
            >
              <Link to={`/cakes?category=${category.slug}`} className="aspect-[4/3] bg-[#F7EFE8] overflow-hidden block">
                <SafeImage
                  src={category.image.url}
                  alt={category.image.alt}
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </Link>
              <div className="p-6 flex flex-col flex-1">
                <span className="text-xs text-[#8A7770] mb-1">
                  {category.itemCountLabel}
                </span>
                <h2 className="font-serif text-2xl font-medium text-[#633D3D] mb-2">
                  {category.name}
                </h2>
                <p className="text-sm text-[#8A7770] leading-relaxed mb-6 flex-1">
                  {category.description}
                </p>
                <Link
                  to={`/cakes?category=${category.slug}`}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
                >
                  <span>Explore Cakes</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
