'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { PRICING_TIERS, formatPrice, type PricingTier } from '@/lib/stripe';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  CreditCard, 
  Calendar, 
  TrendingUp, 
  Settings, 
  AlertCircle,
  Crown,
  Zap
} from 'lucide-react';

interface UserSubscription {
  subscription_tier: PricingTier;
  subscription_status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  stripe_customer_id: string | null;
}

interface UserUsage {
  calculators_created: number;
  ai_generations_used: number;
  calculators_saved: number;
}

export default function BillingPage() {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [usage, setUsage] = useState<UserUsage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isManaging, setIsManaging] = useState(false);

  useEffect(() => {
    if (user) {
      fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    try {
      const response = await fetch('/api/user/billing');
      if (response.ok) {
        const data = await response.json();
        setSubscription(data.subscription);
        setUsage(data.usage);
      }
    } catch (error) {
      console.error('Error fetching billing data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleManageBilling = async () => {
    setIsManaging(true);
    try {
      const response = await fetch('/api/stripe/create-portal-session', {
        method: 'POST',
      });
      
      if (response.ok) {
        const { url } = await response.json();
        window.location.href = url;
      }
    } catch (error) {
      console.error('Error creating portal session:', error);
    } finally {
      setIsManaging(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            No Subscription Found
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            You don't have an active subscription. Start with our free plan!
          </p>
          <Button onClick={() => window.location.href = '/pricing'}>
            View Pricing Plans
          </Button>
        </div>
      </div>
    );
  }

  const currentTier = PRICING_TIERS[subscription.subscription_tier];
  const calculatorUsagePercent = currentTier.calculators === -1 ? 0 : 
    Math.min((usage?.calculators_saved || 0) / currentTier.calculators * 100, 100);
  const generationUsagePercent = Math.min(
    (usage?.ai_generations_used || 0) / currentTier.aiGenerations * 100, 
    100
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Billing & Usage
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Manage your subscription and track your usage
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          {/* Current Plan */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {subscription.subscription_tier === 'FREE' && <Zap className="w-5 h-5 text-green-500" />}
                    {subscription.subscription_tier === 'PRO' && <Crown className="w-5 h-5 text-blue-500" />}
                    {subscription.subscription_tier === 'ENTERPRISE' && <Crown className="w-5 h-5 text-purple-500" />}
                    {currentTier.name} Plan
                  </CardTitle>
                  <CardDescription>
                    {formatPrice(currentTier.price)}
                    {currentTier.price > 0 && '/month'}
                  </CardDescription>
                </div>
                <Badge 
                  variant={subscription.subscription_status === 'active' ? 'default' : 'destructive'}
                  className="capitalize"
                >
                  {subscription.subscription_status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {subscription.current_period_end && (
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                    <Calendar className="w-4 h-4" />
                    {subscription.cancel_at_period_end ? (
                      <span>
                        Subscription ends on {new Date(subscription.current_period_end).toLocaleDateString()}
                      </span>
                    ) : (
                      <span>
                        Next billing date: {new Date(subscription.current_period_end).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                )}

                {subscription.cancel_at_period_end && (
                  <div className="flex items-center gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                    <AlertCircle className="w-4 h-4 text-yellow-600" />
                    <span className="text-sm text-yellow-800 dark:text-yellow-200">
                      Your subscription will be canceled at the end of the current period.
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {currentTier.features.slice(0, 3).map((feature, index) => (
                    <Badge key={index} variant="secondary">
                      {feature}
                    </Badge>
                  ))}
                  {currentTier.features.length > 3 && (
                    <Badge variant="outline">
                      +{currentTier.features.length - 3} more
                    </Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                onClick={handleManageBilling}
                disabled={isManaging || !subscription.stripe_customer_id}
                className="w-full"
              >
                {isManaging ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Loading...
                  </div>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 mr-2" />
                    Manage Billing
                  </>
                )}
              </Button>
              
              <Button 
                variant="outline" 
                onClick={() => window.location.href = '/pricing'}
                className="w-full"
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                {subscription.subscription_tier === 'FREE' ? 'Upgrade Plan' : 'Change Plan'}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Usage Statistics */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Saved Calculators</CardTitle>
              <CardDescription>
                {usage?.calculators_saved || 0} of {currentTier.calculators === -1 ? '∞' : currentTier.calculators} used
              </CardDescription>
            </CardHeader>
            <CardContent>
              {currentTier.calculators !== -1 && (
                <div className="space-y-2">
                  <Progress value={calculatorUsagePercent} className="w-full" />
                  <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                    <span>{usage?.calculators_saved || 0} used</span>
                    <span>{currentTier.calculators - (usage?.calculators_saved || 0)} remaining</span>
                  </div>
                </div>
              )}
              {currentTier.calculators === -1 && (
                <div className="text-center py-4">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">∞</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Unlimited</div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>AI Generations This Month</CardTitle>
              <CardDescription>
                {usage?.ai_generations_used || 0} of {currentTier.aiGenerations} used
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Progress value={generationUsagePercent} className="w-full" />
                <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                  <span>{usage?.ai_generations_used || 0} used</span>
                  <span>{currentTier.aiGenerations - (usage?.ai_generations_used || 0)} remaining</span>
                </div>
              </div>
              {generationUsagePercent > 80 && (
                <div className="mt-3 p-2 bg-orange-50 dark:bg-orange-900/20 rounded text-sm text-orange-800 dark:text-orange-200">
                  You're running low on AI generations. Consider upgrading for more.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}