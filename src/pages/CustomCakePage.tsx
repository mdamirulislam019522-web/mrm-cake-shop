import { useEffect, useState } from 'react';
import { CheckCircle2, Info, Link2, Upload, X } from 'lucide-react';
import { SeoHead } from '../components/common/SeoHead';
import { useStorefront } from '../context/StorefrontContext';
import { submitCustomCakeRequest } from '../lib/api/orders';
import { isValidBangladeshMobile } from '../lib/format';
import { CakeSize, EggOption } from '../types';

const CAKE_TYPES = [
  'Birthday Celebration Cake',
  'Wedding / Engagement Tiered Cake',
  'Minimalist Bento Cake',
  'Anniversary Floral Cake',
  'Themed Children’s Cake',
];

const SIZES: CakeSize[] = ['0.5 lb', '1 lb', '2 lb', '3 lb'];

const FLAVOURS = [
  'Belgian Dark Chocolate',
  'Strawberry Chantilly',
  'Madagascar Vanilla Bean',
  'Damask Rose & Pistachio',
  'Lemon Curd & Elderflower',
  'Hazelnut Praline Mocha',
];

export function CustomCakePage() {
  const { shopSettings } = useStorefront();
  const [customerName, setCustomerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [cakeType, setCakeType] = useState(CAKE_TYPES[0]);
  const [size, setSize] = useState<CakeSize>('2 lb');
  const [flavour, setFlavour] = useState(FLAVOURS[0]);
  const [eggOption, setEggOption] = useState<EggOption>('With Egg');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [referenceImageUrl, setReferenceImageUrl] = useState('');
  const [instructions, setInstructions] = useState('');
  const [referenceFileName, setReferenceFileName] = useState<string>('');
  const [referencePreviewUrl, setReferencePreviewUrl] = useState<string>('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedRequest, setSubmittedRequest] = useState<{
    id: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (referencePreviewUrl) {
        URL.revokeObjectURL(referencePreviewUrl);
      }
    };
  }, [referencePreviewUrl]);

  const minDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (referencePreviewUrl) {
      URL.revokeObjectURL(referencePreviewUrl);
    }
    setReferenceFileName(file.name);
    setReferencePreviewUrl(URL.createObjectURL(file));
  };

  const clearReferenceImage = () => {
    if (referencePreviewUrl) {
      URL.revokeObjectURL(referencePreviewUrl);
    }
    setReferenceFileName('');
    setReferencePreviewUrl('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    const nextErrors: Record<string, string> = {};

    if (customerName.trim().length < 2) {
      nextErrors.customerName = 'Please enter your full name.';
    }
    if (!isValidBangladeshMobile(mobile)) {
      nextErrors.mobile = 'Enter a valid Bangladesh mobile number (e.g. 017XXXXXXXX).';
    }
    if (!deliveryDate) {
      nextErrors.deliveryDate = 'Please select a preferred delivery date.';
    }
    if (deliveryAddress.trim().length < 8) {
      nextErrors.deliveryAddress = 'Please provide your delivery area and street address.';
    }
    if (referenceImageUrl.trim()) {
      try {
        const parsed = new URL(referenceImageUrl.trim());
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          nextErrors.referenceImageUrl = 'Reference URL must start with https:// or http://';
        }
      } catch {
        nextErrors.referenceImageUrl = 'Please enter a valid inspiration image URL.';
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const noteParts = [instructions.trim()];
    if (referenceFileName && !referenceImageUrl.trim()) {
      noteParts.push(`[Local inspiration image selected: ${referenceFileName}]`);
    }

    setSubmitting(true);
    try {
      const res = await submitCustomCakeRequest({
        customerName: customerName.trim(),
        phone: mobile.trim(),
        cakeType,
        cakeSize: size,
        flavour,
        eggType: eggOption,
        deliveryDate,
        deliveryAddress: deliveryAddress.trim(),
        referenceImageUrl: referenceImageUrl.trim() || undefined,
        specialInstructions: noteParts.filter(Boolean).join('\n'),
      });
      setSubmittedRequest({
        id: res.request.id.slice(0, 8).toUpperCase(),
        message: res.message,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your request right now. Please try again or contact us on WhatsApp.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const cleanWhatsapp = shopSettings.whatsappNumber.replace(/[^\d]/g, '');
  const whatsappUrl =
    cleanWhatsapp.length >= 10
      ? `https://wa.me/${cleanWhatsapp.startsWith('0') ? `88${cleanWhatsapp}` : cleanWhatsapp}?text=${encodeURIComponent(
          `Hello ${shopSettings.shopName}, I submitted custom cake request ${submittedRequest?.id ?? ''} for ${deliveryDate}.`
        )}`
      : null;

  return (
    <div className="bg-[#FFF9F3]">
      <SeoHead
        title="Custom Cake Request"
        description="Commission a custom birthday, wedding, anniversary, or minimalist bento cake baked to order by Maison Cake in Bangladesh."
      />
      <section className="bg-[#F7EFE8]/70 border-b border-[#EDE3DC] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770] mb-2">
            Bespoke Patisserie
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#633D3D] mb-2">
            Request a Custom Cake
          </h1>
          <p className="text-sm sm:text-base text-[#8A7770] max-w-2xl">
            Share your celebration vision, flavour pairing, and inspiration details. Our pastry studio crafts custom cakes tailored to your occasion.
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-8 p-4 bg-[#F7EFE8] border border-[#EDE3DC] rounded-lg flex items-start gap-3 text-sm text-[#633D3D]">
          <Info className="w-4 h-4 text-[#C98F94] shrink-0 mt-0.5" />
          <p>
            <strong>Pricing Note:</strong> Final pricing for custom designs depends on sculptural detail, floral work, and tier structure, and will be confirmed directly by {shopSettings.shopName} before baking begins.
          </p>
        </div>

        {submittedRequest ? (
          <div className="bg-white border border-[#EDE3DC] rounded-lg p-8 sm:p-10 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#633D3D] mx-auto stroke-[1.5]" />
            <p className="text-xs uppercase tracking-[0.18em] text-[#8A7770]">
              Inquiry Received · REF-{submittedRequest.id}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#633D3D]">
              Thank You, {customerName}
            </h2>
            <p className="text-sm text-[#8A7770] max-w-lg mx-auto leading-relaxed">
              {submittedRequest.message} Our atelier team has received your request for a{' '}
              <strong>
                {size} {flavour}
              </strong>{' '}
              ({cakeType}, {eggOption}) for <strong>{deliveryDate}</strong> and will contact you on {mobile}.
            </p>
            <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-6 py-2.5 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors"
                >
                  Share Inspiration Photo on WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubmittedRequest(null);
                  setInstructions('');
                  setReferenceImageUrl('');
                  clearReferenceImage();
                }}
                className="px-6 py-2.5 border border-[#EDE3DC] text-[#633D3D] text-sm font-medium rounded-md hover:bg-[#F7EFE8] transition-colors"
              >
                Submit Another Request
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-white border border-[#EDE3DC] rounded-lg p-6 sm:p-8 space-y-6"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="cc-name" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Customer Name *
                </label>
                <input
                  id="cc-name"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D]"
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label htmlFor="cc-mobile" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  id="cc-mobile"
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D]"
                />
                {errors.mobile && (
                  <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.mobile}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="cc-type" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Cake Type
                </label>
                <select
                  id="cc-type"
                  value={cakeType}
                  onChange={(e) => setCakeType(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D]"
                >
                  {CAKE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="cc-flavour" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Flavour
                </label>
                <select
                  id="cc-flavour"
                  value={flavour}
                  onChange={(e) => setFlavour(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D]"
                >
                  {FLAVOURS.map((flav) => (
                    <option key={flav} value={flav}>
                      {flav}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <span className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Cake Size
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      className={`py-2 px-3 rounded-md border text-sm transition-colors ${
                        size === s
                          ? 'bg-[#633D3D] border-[#633D3D] text-[#FFF9F3] font-medium'
                          : 'bg-[#FFF9F3] border-[#EDE3DC] text-[#292321]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Egg / Eggless
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(['With Egg', 'Eggless'] as EggOption[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setEggOption(opt)}
                      className={`py-2 px-2 rounded-md border text-sm transition-colors ${
                        eggOption === opt
                          ? 'bg-[#633D3D] border-[#633D3D] text-[#FFF9F3] font-medium'
                          : 'bg-[#FFF9F3] border-[#EDE3DC] text-[#292321]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="cc-date" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Preferred Delivery Date *
                </label>
                <input
                  id="cc-date"
                  type="date"
                  min={minDate}
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full px-3.5 py-2 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D]"
                />
                {errors.deliveryDate && (
                  <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.deliveryDate}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="cc-address" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                Delivery Address *
              </label>
              <input
                id="cc-address"
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="House, Road, Area, and District"
                className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D]"
              />
              {errors.deliveryAddress && (
                <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.deliveryAddress}</p>
              )}
            </div>

            <div>
              <label htmlFor="cc-notes" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                Special Instructions & Inscription
              </label>
              <textarea
                id="cc-notes"
                rows={4}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Colour palette, cake inscription wording, floral styling, or allergy notes..."
                className="w-full px-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D]"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label htmlFor="cc-ref-url" className="block text-sm font-medium text-[#633D3D] mb-1.5">
                  Inspiration Image Link (Optional)
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-[#8A7770] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="cc-ref-url"
                    type="url"
                    value={referenceImageUrl}
                    onChange={(e) => setReferenceImageUrl(e.target.value)}
                    placeholder="https://... (link to a cake photo you like)"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFF9F3] border border-[#EDE3DC] rounded-md text-sm text-[#292321] focus:outline-none focus:border-[#633D3D]"
                  />
                </div>
                {errors.referenceImageUrl && (
                  <p className="mt-1 text-xs text-[#633D3D] font-medium">{errors.referenceImageUrl}</p>
                )}
              </div>

              {!referencePreviewUrl ? (
                <label className="flex flex-col items-center justify-center border border-dashed border-[#C98F94] rounded-lg p-5 bg-[#FFF9F3] cursor-pointer hover:bg-[#F7EFE8]/60 transition-colors">
                  <Upload className="w-5 h-5 text-[#633D3D] mb-1.5 stroke-[1.5]" />
                  <span className="text-xs font-medium text-[#633D3D]">
                    Preview a reference photo locally from your device
                  </span>
                  <span className="text-[11px] text-[#8A7770] mt-0.5">
                    You can also share the photo directly on WhatsApp after submitting
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="flex items-center gap-4 p-3 border border-[#EDE3DC] rounded-lg bg-[#FFF9F3]">
                  <img
                    src={referencePreviewUrl}
                    alt="Selected cake reference"
                    className="w-16 h-16 object-cover rounded-md border border-[#EDE3DC]"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#633D3D] truncate">
                      {referenceFileName}
                    </p>
                    <p className="text-xs text-[#8A7770]">
                      Local preview (share via WhatsApp after submitting)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={clearReferenceImage}
                    aria-label="Remove selected reference image"
                    className="p-2 text-[#8A7770] hover:text-[#633D3D]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {submitError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700">
                {submitError}
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#EDE3DC]">
              <p className="text-xs text-[#8A7770]">
                Our pastry team responds within business hours ({shopSettings.businessHours}).
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3 bg-[#633D3D] text-[#FFF9F3] text-sm font-medium rounded-md hover:bg-[#292321] transition-colors whitespace-nowrap disabled:opacity-50"
              >
                {submitting ? 'Submitting Request...' : 'Submit Custom Request'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
