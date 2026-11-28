import { Category } from '../types';
import { MEDIA_ASSETS } from './media';

export const CATEGORIES: Category[] = [
  {
    id: 'cat-birthday',
    slug: 'birthday-cakes',
    name: 'Birthday Cakes',
    description: 'Layered celebration cakes crafted for memorable milestones and candlelit wishes.',
    image: MEDIA_ASSETS.strawberryHero,
    itemCountLabel: 'Signature Editions',
  },
  {
    id: 'cat-chocolate',
    slug: 'chocolate-cakes',
    name: 'Chocolate Cakes',
    description: 'Deep single-origin dark cocoa sponges finished with satin Belgian chocolate ganache.',
    image: MEDIA_ASSETS.chocolateTruffle,
    itemCountLabel: 'Rich Cocoa',
  },
  {
    id: 'cat-bento',
    slug: 'bento-cakes',
    name: 'Bento Cakes',
    description: 'Petite 4-inch minimalist lunchbox cakes tailored for intimate gifts and sweet gestures.',
    image: MEDIA_ASSETS.koreanBento,
    itemCountLabel: 'Petite & Personal',
  },
  {
    id: 'cat-wedding',
    slug: 'wedding-cakes',
    name: 'Wedding Cakes',
    description: 'Architectural multi-tier floral creations dressed in Swiss meringue buttercream.',
    image: MEDIA_ASSETS.roseGarden,
    itemCountLabel: 'Bespoke Tiers',
  },
  {
    id: 'cat-custom',
    slug: 'custom-cakes',
    name: 'Custom Cakes',
    description: 'Made-to-order designs sculpted to match your theme, palette, and celebration.',
    image: MEDIA_ASSETS.vanillaCloud,
    itemCountLabel: 'Tailored Atelier',
  },
  {
    id: 'cat-cupcakes',
    slug: 'cupcakes',
    name: 'Cupcakes',
    description: 'Boxed assortments of silk-piped vanilla, rosewater, and dark chocolate cupcakes.',
    image: MEDIA_ASSETS.cupcakesAtelier,
    itemCountLabel: 'Gift Boxes',
  },
];
