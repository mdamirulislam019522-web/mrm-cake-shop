import { useState } from 'react';
import { CakeSlice } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  lazy?: boolean;
  fallbackLabel?: string;
  sizes?: string;
}

const CLOUDINARY_UPLOAD_MARKER = '/image/upload/';

function buildCloudinaryVariant(url: string, width: number): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'res.cloudinary.com') return null;
    const idx = parsed.pathname.indexOf(CLOUDINARY_UPLOAD_MARKER);
    if (idx === -1) return null;

    const prefix = parsed.pathname.slice(0, idx + CLOUDINARY_UPLOAD_MARKER.length);
    const rest = parsed.pathname.slice(idx + CLOUDINARY_UPLOAD_MARKER.length);
    if (!rest) return null;

    // Avoid duplicating transformations if already transformed
    const firstSegment = rest.split('/')[0] ?? '';
    if (firstSegment.includes(',') || /^(?:w|h|c|f|q)_/.test(firstSegment)) {
      return null;
    }

    parsed.pathname = `${prefix}f_auto,q_auto,c_limit,w_${width}/${rest}`;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function SafeImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  containerClassName = '',
  lazy = true,
  fallbackLabel,
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw',
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#F7EFE8] text-[#633D3D] p-6 text-center ${containerClassName}`}
      >
        <CakeSlice className="w-8 h-8 text-[#C98F94] mb-2 stroke-[1.5]" />
        <span className="font-serif text-sm text-[#633D3D] tracking-wide">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  const w400 = buildCloudinaryVariant(src, 400);
  const w800 = buildCloudinaryVariant(src, 800);
  const w1200 = buildCloudinaryVariant(src, 1200);
  const srcSet =
    w400 && w800 && w1200 ? `${w400} 400w, ${w800} 800w, ${w1200} 1200w` : undefined;

  return (
    <img
      src={w800 ?? src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      loading={lazy ? 'lazy' : 'eager'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
