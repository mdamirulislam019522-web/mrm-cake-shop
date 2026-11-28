export interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FAQItem[] = [
  {
    id: 'faq-how-to-order',
    question: 'How to order cakes?',
    answer:
      'Browse our signature collection under Our Cakes, select your preferred weight (0.5 lb to 3 lb), flavour, and Egg or Eggless option, then add it to your bag and complete the checkout details. For bespoke themes or multi-tier designs, submit a request via the Custom Cake page.',
  },
  {
    id: 'faq-advance-notice',
    question: 'How much advance notice is required?',
    answer:
      'Signature cakes and bento cakes typically require 12 to 24 hours advance notice so each sponge is baked fresh to order. Multi-tier wedding cakes and intricate custom designs are best reserved 3 to 5 days ahead.',
  },
  {
    id: 'faq-custom-designs',
    question: 'Can customers request custom designs?',
    answer:
      'Yes. Visit our Custom Cake page to share your preferred flavour, weight, delivery date, colour palette, and a reference photo. Our pastry team reviews every request and confirms final pricing and feasibility directly with you.',
  },
  {
    id: 'faq-payment-methods',
    question: 'What payment methods are available?',
    answer:
      'Orders can be placed using Cash on Delivery, Manual bKash, or Manual Nagad. For Manual bKash and Nagad transfers, simply enter your Transaction ID at checkout so our patisserie team can verify your payment before baking begins.',
  },
  {
    id: 'faq-home-delivery',
    question: 'Do you offer home delivery?',
    answer:
      'Yes, we offer temperature-conscious doorstep delivery across Dhaka and selected surrounding districts. Delivery charges are calculated based on your district and order subtotal.',
  },
  {
    id: 'faq-change-order',
    question: 'Can customers change an order?',
    answer:
      'Changes to cake wording, delivery slot, or flavour can usually be accommodated if requested at least 12 hours prior to scheduled preparation. Please contact our atelier team with your Order ID as early as possible.',
  },
  {
    id: 'faq-track-order',
    question: 'How can an order be tracked?',
    answer:
      'Visit the Track Order page and enter your Order ID along with your mobile number to view live preparation and delivery stages from Pending through Delivered.',
  },
];
