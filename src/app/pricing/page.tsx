'use client';

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { PRICING_TIERS, formatPrice, type PricingTier } from '@/lib/stripe';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, Star, Zap } from 'lucide-react';

export default function PricingPage() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState<PricingTier | null>(null);

  const handleSubscribe = async (tier: PricingTier) => {
    if (!user) {
      // Redirect to login or show auth modal
      return;
    }

    if (tier === 'FREE') {
      // Handle downgrade to free tier
      return;
    }

    setIsLoading(tier);

    try {
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId: PRICING_TIERS[tier].priceId,
          tier,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (error) {
      console.error('Error creating checkout session:', error);
      // Handle error - show toast or error message
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Choose Your Plan
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Unlock the full potential of AI-powered calculator generation. 
            Start free and scale as you grow.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {(Object.entries(PRICING_TIERS) as [PricingTier, typeof PRICING_TIERS[PricingTier]][]).map(([tierKey, tier]) => (
            <Card 
              key={tierKey} 
              className={`relative ${tier.popular ? 'ring-2 ring-blue-500 scale-105' : ''} transition-transform hover:scale-105`}
            >
              {tier.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-1 rounded-full text-sm font-medium flex items-center gap-1">
                    <Star className="w-4 h-4" />
                    Most Popular
                  </span>
                </div>
              )}

              <CardHeader className="text-center pb-8 pt-8">
                <CardTitle className="text-2xl font-bold flex items-center justify-center gap-2">
                  {tierKey === 'FREE' && <Zap className="w-6 h-6 text-green-500" />}
                  {tierKey === 'PRO' && <Zap className="w-6 h-6 text-blue-500" />}
                  {tierKey === 'ENTERPRISE' && <Zap className="w-6 h-6 text-purple-500" />}
                  {tier.name}
                </CardTitle>
                <div className="mt-4">
                  <span className="text-4xl font-bold">{formatPrice(tier.price)}</span>
                  {tier.price > 0 && <span className="text-gray-600 dark:text-gray-400">/month</span>}
                </div>
                <CardDescription className="mt-2">
                  {tierKey === 'FREE' && 'Perfect for getting started'}
                  {tierKey === 'PRO' && 'For serious calculator creators'}
                  {tierKey === 'ENTERPRISE' && 'For teams and businesses'}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <ul className="space-y-3">
                  {tier.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-gray-600 dark:text-gray-300">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-4">
                  <Button
                    className={`w-full ${tier.popular ? 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700' : ''}`}
                    variant={tier.popular ? 'default' : 'outline'}
                    onClick={() => handleSubscribe(tierKey)}
                    disabled={isLoading !== null}
                  >
                    {isLoading === tierKey ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        Loading...
                      </div>
                    ) : (
                      <>
                        {tierKey === 'FREE' ? 'Get Started Free' : `Subscribe to ${tier.name}`}
                      </>
                    )}
                  </Button>
                </div>

                <div className="text-center text-xs text-gray-500 dark:text-gray-400">
                  {tierKey !== 'FREE' && 'Cancel anytime • No setup fees'}
                  {tierKey === 'FREE' && 'No credit card required'}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Frequently Asked Questions
          </h2>
          <div className="max-w-3xl mx-auto space-y-6 text-left">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                Can I change my plan anytime?
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Yes! You can upgrade, downgrade, or cancel your subscription at any time. 
                Changes take effect at the next billing cycle.
              </p>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                What happens to my calculators if I downgrade?
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                Your existing calculators remain accessible, but you won't be able to create 
                new ones beyond your plan's limit until you upgrade again.
              </p>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                Do you offer refunds?
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                We offer a 30-day money-back guarantee. If you're not satisfied, 
                contact support for a full refund.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}