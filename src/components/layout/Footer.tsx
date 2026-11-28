import { Instagram, Facebook, MapPin, Phone, Mail, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FOOTER_QUICK_LINKS, FOOTER_SUPPORT_LINKS } from '../../config/navigation';
import { useStorefront } from '../../context/StorefrontContext';
import { sanitizeLinkHref } from '../../lib/storefront';
import { BrandWordmark } from '../common/BrandWordmark';

export function Footer() {
  const { shopSettings } = useStorefront();

  const paymentLabels = [
    shopSettings.paymentSettings.cashOnDelivery ? 'Cash on Delivery' : null,
    shopSettings.paymentSettings.bkash ? 'bKash' : null,
    shopSettings.paymentSettings.nagad ? 'Nagad' : null,
  ].filter((v): v is string => Boolean(v));

  return (
    <footer className="bg-[#292321] text-[#FFF9F3] border-t border-[#633D3D]/30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
          <div className="space-y-4">
            <BrandWordmark light />
            <p className="text-sm text-[#E8BFC2]/90 leading-relaxed max-w-xs">
              {shopSettings.brandDescription}
            </p>
            <div className="flex items-center gap-3 pt-1">
              <a
                href={sanitizeLinkHref(shopSettings.socialLinks.instagram, 'https://instagram.com')}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 rounded-md border border-[#8A7770]/40 flex items-center justify-center text-[#FFF9F3] hover:border-[#E8BFC2] hover:text-[#E8BFC2] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={sanitizeLinkHref(shopSettings.socialLinks.facebook, 'https://facebook.com')}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="w-9 h-9 rounded-md border border-[#8A7770]/40 flex items-center justify-center text-[#FFF9F3] hover:border-[#E8BFC2] hover:text-[#E8BFC2] transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-serif text-base font-medium text-[#FFF9F3] mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              {FOOTER_QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-[#F7EFE8]/80 hover:text-[#E8BFC2] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-base font-medium text-[#FFF9F3] mb-4">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm">
              {FOOTER_SUPPORT_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-[#F7EFE8]/80 hover:text-[#E8BFC2] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-base font-medium text-[#FFF9F3] mb-4">
              Atelier Contact
            </h3>
            <ul className="space-y-3 text-sm text-[#F7EFE8]/80">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#C98F94] shrink-0 mt-0.5" />
                <span>{shopSettings.phone}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-[#C98F94] shrink-0 mt-0.5" />
                <span className="break-all">{shopSettings.email}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#C98F94] shrink-0 mt-0.5" />
                <span>{shopSettings.address}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#C98F94] shrink-0 mt-0.5" />
                <span>{shopSettings.businessHours}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-[#8A7770]/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F7EFE8]/70">
          <p>© {new Date().getFullYear()} {shopSettings.shopName}. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-2 text-[#F7EFE8]/80">
            <span className="text-[#8A7770]">Accepted Payment Options:</span>
            {paymentLabels.map((label) => (
              <span key={label} className="inline-flex items-center gap-2">
                <span className="border border-[#8A7770]/40 px-2.5 py-0.5 rounded-sm text-[#FFF9F3]">
                  {label}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
