import { NextRequest, NextResponse } from 'next/server';
import { stripe, getTierByPriceId } from '@/lib/stripe-server';
import { createServerClient } from '@/lib/supabase';
import { cookies } from 'next/headers';
import Stripe from 'stripe';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  // Initialize Supabase client (for webhook context, we'll use service role)
  const supabase = createServerClient(await cookies(), {
    serviceRole: true,
  });

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        
        if (session.mode === 'subscription' && session.subscription) {
          const subscription = await stripe.subscriptions.retrieve(
            session.subscription as string
          );
          
          const userId = session.metadata?.supabase_user_id;
          const tier = session.metadata?.tier;
          
          if (userId && tier) {
            await updateUserSubscription(supabase, userId, subscription, tier);
          }
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.supabase_user_id;
        const tier = subscription.metadata?.tier;

        if (userId && tier) {
          await updateUserSubscription(supabase, userId, subscription, tier);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata?.supabase_user_id;

        if (userId) {
          // Downgrade to free tier
          await supabase
            .from('users')
            .update({
              subscription_tier: 'FREE',
              subscription_status: 'canceled',
              stripe_subscription_id: null,
              current_period_start: null,
              current_period_end: null,
              cancel_at_period_end: false,
              updated_at: new Date().toISOString(),
            })
            .eq('id', userId);

          // Log billing event
          await logBillingEvent(supabase, userId, event);
        }
        break;
      }

      case 'invoice.payment_succeeded':
      case 'invoice.payment_failed': {
        const invoice = event.data.object as any;
        const subscriptionId = invoice.subscription as string;

        if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const userId = subscription.metadata?.supabase_user_id;

          if (userId) {
            await logBillingEvent(supabase, userId, event);

            // Update subscription status if payment failed
            if (event.type === 'invoice.payment_failed') {
              await supabase
                .from('users')
                .update({
                  subscription_status: 'past_due',
                  updated_at: new Date().toISOString(),
                })
                .eq('id', userId);
            }
          }
        }
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}

async function updateUserSubscription(
  supabase: any,
  userId: string,
  subscription: any,
  tier: string
) {
  const priceId = subscription.items.data[0]?.price?.id;
  const detectedTier = priceId ? getTierByPriceId(priceId) : tier;

  await supabase
    .from('users')
    .update({
      subscription_tier: detectedTier || tier,
      subscription_status: subscription.status,
      stripe_subscription_id: subscription.id,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      cancel_at_period_end: subscription.cancel_at_period_end,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);
}

async function logBillingEvent(
  supabase: any,
  userId: string,
  event: Stripe.Event
) {
  const obj = event.data.object as any;
  
  await supabase
    .from('billing_events')
    .insert({
      user_id: userId,
      stripe_event_id: event.id,
      event_type: event.type,
      subscription_id: obj.subscription || null,
      customer_id: obj.customer || null,
      amount: obj.amount_paid || obj.amount_due || null,
      currency: obj.currency || 'usd',
      status: obj.status || null,
      metadata: obj,
    });
}