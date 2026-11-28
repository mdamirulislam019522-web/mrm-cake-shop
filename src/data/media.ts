import { MediaAsset } from '../types';

/**
 * Centralized Media Registry
 * Phase 1 uses local generated patisserie assets.
 * Phase 3 will replace `url` / `cloudinaryPublicId` with Cloudinary CDN URLs.
 */
export const MEDIA_ASSETS: Record<string, MediaAsset> = {
  strawberryHero: {
    id: 'media-strawberry-hero',
    url: '/src/assets/images/hero_strawberry_cream_cake_1795835132886.jpg',
    alt: 'Handcrafted Strawberry Dream Chantilly Cake on a travertine stand',
  },
  chocolateTruffle: {
    id: 'media-chocolate-truffle',
    url: '/src/assets/images/cake_chocolate_truffle_1795835133643.jpg',
    alt: 'Belgian dark chocolate truffle ganache cake with fine cocoa shavings',
  },
  roseGarden: {
    id: 'media-rose-garden',
    url: '/src/assets/images/cake_rose_garden_1795835134418.jpg',
    alt: 'Two-tier Rose Garden buttercream cake adorned with organic rose petals',
  },
  vanillaCloud: {
    id: 'media-vanilla-cloud',
    url: '/src/assets/images/cake_vanilla_cloud_1795835134923.jpg',
    alt: 'Vanilla bean chiffon cloud cake frosted in velvety whipped ivory cream',
  },
  koreanBento: {
    id: 'media-korean-bento',
    url: '/src/assets/images/cake_korean_bento_1795835135107.jpg',
    alt: 'Minimalist blush Korean bento cake with delicate floral piping in kraft box',
  },
  cupcakesAtelier: {
    id: 'media-cupcakes-atelier',
    url: '/src/assets/images/patisserie_cupcakes_atelier_1795835134726.jpg',
    alt: 'Artisanal patisserie cupcakes with rosewater, vanilla, and cocoa buttercream',
  },
};

export const GALLERY_MEDIA: MediaAsset[] = [
  MEDIA_ASSETS.strawberryHero,
  MEDIA_ASSETS.roseGarden,
  MEDIA_ASSETS.chocolateTruffle,
  MEDIA_ASSETS.koreanBento,
  MEDIA_ASSETS.vanillaCloud,
  MEDIA_ASSETS.cupcakesAtelier,
];
