import Stripe from 'stripe';

// Server-side only Stripe instance
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2025-08-27.basil',
});

export { getTierByPriceId, canUserPerformAction } from './stripe';