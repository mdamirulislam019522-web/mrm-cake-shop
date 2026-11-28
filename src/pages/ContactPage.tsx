import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SeoHead } from '../components/common/SeoHead';
import { useStorefront } from '../context/StorefrontContext';
import { isValidEmail } from '../lib/format';

export function ContactPage() {
  const { shopSettings } = useStorefront();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  const cleanWhatsapp = shopSettings.whatsappNumber.replace(/[^\d]/g, '');
  const whatsappLink =
    cleanWhatsapp.length >= 10
      ? `https://wa.me/${cleanWhatsapp.startsWith('0') ? `88${cleanWhatsapp}` : cleanWhatsapp}`
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = 'Please enter your name.';
    if (!isValidEmail(email)) nextErrors.email = 'Please enter a valid email address.';
    if (message.trim().length < 10) nextErrors.message = 'Please write a brief message.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSent(true);
  };

  return (
    <div className="bg-[#FFF9F3]">
      <SeoHead
        title="Contact Our Atelier"
        description={`Reach ${shopSettings.shopName} for cake sizing advice, custom inquiries, delivery coverage in ${shopSettings.district || 'Dhaka'}, and tasting studio hours.`}
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
            Get in Touch
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] mb-2">
            Contact Our Atelier
          </h1>
          <p className="text-sm sm:text-base text-[#8A7770] max-w-2xl">
            Questions about flavours, sizing, or event dates? Reach out to {shopSettings.shopName} using the details or message form below.
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border border-[#EDE3DC] rounded-lg p-6 space-y-5">
              <h2 className="font-serif text-xl font-medium text-[#633D3D]">
                Atelier Details
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="text-xs text-[#8A7770] block">Phone</span>
                    <span className="text-[#292321]">{shopSettings.phone}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MessageCircle className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="text-xs text-[#8A7770] block">WhatsApp</span>
                    {whatsappLink ? (
                      <a
                        href={whatsappLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#633D3D] hover:underline font-medium"
                      >
                        {shopSettings.whatsappNumber}
                      </a>
                    ) : (
                      <span className="text-[#292321]">{shopSettings.whatsappNumber}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="text-xs text-[#8A7770] block">Email</span>
                    <span className="text-[#292321] break-all">{shopSettings.email}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="text-xs text-[#8A7770] block">Address</span>
                    <span className="text-[#292321]">{shopSettings.address}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#C98F94] shrink-0 mt-1" />
                  <div>
                    <span className="text-xs text-[#8A7770] block">Business Hours</span>
                    <span className="text-[#292321] block">{shopSettings.businessHours}</span>
                    {shopSettings.closedDays && (
                      <span className="text-xs text-[#8A7770] block mt-0.5">
                        Closed: {shopSettings.closedDays}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#F7EFE8] border border-[#EDE3DC] rounded-lg p-6 space-y-2">
              <p className="font-serif text-base font-medium text-[#633D3D]">
                Delivery Coverage ({shopSettings.district})
              </p>
              <p className="text-xs text-[#8A7770] leading-relaxed">
                {shopSettings.deliveryAreas.length > 0
                  ? `Primary delivery zones: ${shopSettings.deliveryAreas.join(', ')}.`
                  : 'Chilled courier delivery across Dhaka and nearby districts.'}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            {sent ? (
              <div className="bg-white border border-[#EDE3DC] rounded-lg p-10 text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-[#633D3D] mx-auto stroke-[1.5]" />
                <h2 className="font-serif text-2xl text-[#633D3D]">
                  Thank You, {name}
                </h2>
                <p className="text-sm text-[#8A7770] max-w-md mx-auto">
                  Your message has been noted. For immediate assistance with an upcoming celebration or custom quote, feel free to reach us via WhatsApp or phone.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setMessage('');
                    setSubject('');
                  }}
                  className="px-6 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="bg-white border border-[#EDE3DC] rounded-lg p-6 sm:p-8 space-y-5"
              >
                <h2 className="font-serif text-2xl font-medium text-[#633D3D] pb-3 border-b border-[#EDE3DC]">
                  Send a Note
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="ct-name" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                      Your Name *
                    </label>
                    <input
                      id="ct-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                    />
                    {errors.name && <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.name}</p>}
                  </div>

                  <div>
                    <label htmlFor="ct-email" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      id="ct-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                    />
                    {errors.email && <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.email}</p>}
                  </div>
                </div>

                <div>
                  <label htmlFor="ct-subject" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Subject
                  </label>
                  <input
                    id="ct-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Order inquiry, custom tasting, or event date"
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  />
                </div>

                <div>
                  <label htmlFor="ct-message" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                    Message *
                  </label>
                  <textarea
                    id="ct-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our pastry team help?"
                    className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm focus:outline-none focus:border-[#633D3D]"
                  />
                  {errors.message && <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.message}</p>}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-7 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
                  >
                    Send Message
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
