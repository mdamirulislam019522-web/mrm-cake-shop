import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export interface SeoHeadProps {
  title: string;
  description: string;
  ogImage?: string;
  ogType?: 'website' | 'product';
  noIndex?: boolean;
  canonicalPath?: string;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function SeoHead({
  title,
  description,
  ogImage,
  ogType = 'website',
  noIndex = false,
  canonicalPath,
  structuredData,
}: SeoHeadProps) {
  const { pathname } = useLocation();
  const structuredJson = structuredData ? JSON.stringify(structuredData) : '';

  useEffect(() => {
    const fullTitle = title.includes('Maison Cake') ? title : `${title} | Maison Cake`;
    document.title = fullTitle;

    const origin = window.location.origin;
    const cleanPath = canonicalPath || pathname;
    const canonicalUrl = `${origin}${cleanPath}`;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    upsertCanonical(canonicalUrl);

    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', description);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', description);

    if (ogImage) {
      const absoluteImage = ogImage.startsWith('http')
        ? ogImage
        : `${origin}${ogImage.startsWith('/') ? ogImage : `/${ogImage}`}`;
      upsertMeta('property', 'og:image', absoluteImage);
      upsertMeta('name', 'twitter:image', absoluteImage);
    }

    const existingScripts = document.head.querySelectorAll('script[data-maison-seo="ld"]');
    existingScripts.forEach((node) => node.remove());

    if (structuredJson) {
      const parsed = JSON.parse(structuredJson);
      const payloads = Array.isArray(parsed) ? parsed : [parsed];
      for (const schema of payloads) {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-maison-seo', 'ld');
        script.textContent = JSON.stringify(schema);
        document.head.appendChild(script);
      }
    }

    return () => {
      document.head
        .querySelectorAll('script[data-maison-seo="ld"]')
        .forEach((node) => node.remove());
    };
  }, [title, description, ogImage, ogType, noIndex, canonicalPath, pathname, structuredJson]);

  return null;
}
