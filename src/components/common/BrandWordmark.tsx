import { Link } from 'react-router-dom';
import { useStorefront } from '../../context/StorefrontContext';

interface BrandWordmarkProps {
  to?: string;
  className?: string;
  light?: boolean;
}

export function BrandWordmark({ to = '/', className = '', light = false }: BrandWordmarkProps) {
  const { shopSettings } = useStorefront();
  return (
    <Link
      to={to}
      className={`font-serif text-xl sm:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 transition-colors ${
        light ? 'text-[#FFF9F3] hover:text-[#E8BFC2]' : 'text-[#633D3D] hover:text-[#292321]'
      } ${className}`}
    >
      {shopSettings.shopName}
    </Link>
  );
}
