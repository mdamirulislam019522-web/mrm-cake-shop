import { Testimonial } from '../types';

/**
 * Sample demonstration testimonials for Phase 1 UI preview.
 * Real customer reviews will be managed via Phase 3 backend integration.
 */
export const TESTIMONIALS: Testimonial[] = [
  {
    id: 'demo-rev-1',
    firstName: 'Nusrat',
    location: 'Dhaka',
    rating: 5,
    reviewText:
      'Ordered the Strawberry Dream Cake for my sister’s birthday dinner. The cream felt featherlight and balanced, not overly sweet at all.',
    productName: 'Strawberry Dream Cake',
    isDemo: true,
  },
  {
    id: 'demo-rev-2',
    firstName: 'Tahmid',
    location: 'Chattogram',
    rating: 5,
    reviewText:
      'The Belgian Chocolate Delight arrived beautifully chilled and tasted rich without feeling heavy. Packaging felt truly thoughtful.',
    productName: 'Belgian Chocolate Delight',
    isDemo: true,
  },
  {
    id: 'demo-rev-3',
    firstName: 'Farhana',
    location: 'Dhaka',
    rating: 5,
    reviewText:
      'Loved the petite Korean Bento Cake for our anniversary evening. The blush floral piping looked delicate and refined.',
    productName: 'Korean Bento Cake',
    isDemo: true,
  },
];
