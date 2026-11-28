import { useState } from 'react';
import { X } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';
import { useStorefront } from '../../context/StorefrontContext';

export function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(false);
  const { shopSettings } = useStorefront();

  if (dismissed) return null;

  const message = !shopSettings.deliveryAvailable
    ? `${shopSettings.shopName} · Online ordering is temporarily paused — contact us directly for special dates.`
    : shopSettings.tagline && shopSettings.tagline !== BRAND_CONFIG.tagline
    ? `${shopSettings.tagline} | Fresh Cakes Made for Your Special Moments`
    : BRAND_CONFIG.announcementText;

  return (
    <div className="bg-[#F7EFE8] border-b border-[#EDE3DC] text-[#633D3D] text-xs py-2 px-4">
      <div className="max-w-6xl mx-auto flex items-center justify-center relative">
        <p className="text-center tracking-wide pr-6 truncate">
          {message}
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss announcement"
          className="absolute right-0 p-1 text-[#8A7770] hover:text-[#633D3D] transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
