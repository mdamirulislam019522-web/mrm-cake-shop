import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '../components/common/SeoHead';
import { FAQ_ITEMS } from '../data/faq';

export function FAQPage() {
  const [openId, setOpenId] = useState<string | null>(FAQ_ITEMS[0]?.id ?? null);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <div className="bg-[#FFF9F3] min-h-[70vh]">
      <SeoHead
        title="Frequently Asked Questions"
        description="Answers on ordering fresh celebration cakes, custom designs, advance notice, manual bKash and Nagad verification, and doorstep delivery."
        structuredData={faqJsonLd}
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
            Assistance
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] mb-2">
            Frequently Asked Questions
          </h1>
          <p className="text-sm sm:text-base text-[#8A7770] max-w-2xl">
            Everything you need to know about ordering, advance notice, custom designs, and delivery.
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="divide-y divide-[#EDE3DC] bg-white border border-[#EDE3DC] rounded-lg px-6">
          {FAQ_ITEMS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="py-5">
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left"
                >
                  <span className="font-serif text-lg font-medium text-[#633D3D]">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#8A7770] shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#633D3D]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm text-[#292321]/85 leading-relaxed pr-6">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-10 p-6 bg-[#F7EFE8] border border-[#EDE3DC] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-lg font-medium text-[#633D3D]">
              Still have a question?
            </h2>
            <p className="text-xs text-[#8A7770] mt-0.5">
              Our atelier team is happy to guide you through cake sizing and custom designs.
            </p>
          </div>
          <Link
            to="/contact"
            className="px-5 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors whitespace-nowrap text-center"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}
