import { loadStripe } from '@stripe/stripe-js';

// Client-side Stripe instance
export const getStripe = () => {
  return loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
};

// Pricing tiers configuration
export const PRICING_TIERS = {
  FREE: {
    name: 'Free',
    price: 0,
    priceId: null,
    calculators: 5,
    aiGenerations: 10,
    features: [
      '5 saved calculators',
      '10 AI generations per month',
      'Basic calculator templates',
      'Public calculator sharing'
    ],
    popular: false,
  },
  PRO: {
    name: 'Pro',
    price: 9.99,
    priceId: process.env.STRIPE_PRO_PRICE_ID,
    calculators: 50,
    aiGenerations: 100,
    features: [
      '50 saved calculators',
      '100 AI generations per month',
      'Advanced calculator templates',
      'Custom branding',
      'Analytics dashboard',
      'Priority support'
    ],
    popular: true,
  },
  ENTERPRISE: {
    name: 'Enterprise',
    price: 29.99,
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID,
    calculators: -1, // unlimited
    aiGenerations: 500,
    features: [
      'Unlimited saved calculators',
      '500 AI generations per month',
      'Custom calculator templates',
      'White-label solution',
      'Team collaboration',
      'API access',
      'Advanced analytics',
      'Dedicated support'
    ],
    popular: false,
  },
} as const;

export type PricingTier = keyof typeof PRICING_TIERS;

// Helper functions
export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(price);
}

export function getTierByPriceId(priceId: string): PricingTier | null {
  const entries = Object.entries(PRICING_TIERS) as [PricingTier, typeof PRICING_TIERS[PricingTier]][];
  const found = entries.find(([, tier]) => tier.priceId === priceId);
  return found ? found[0] : null;
}

export function canUserPerformAction(
  userTier: PricingTier,
  currentUsage: { calculators: number; generations: number },
  action: 'create_calculator' | 'generate_calculator'
): boolean {
  const tier = PRICING_TIERS[userTier];
  
  if (action === 'create_calculator') {
    return tier.calculators === -1 || currentUsage.calculators < tier.calculators;
  }
  
  if (action === 'generate_calculator') {
    return currentUsage.generations < tier.aiGenerations;
  }
  
  return false;
}