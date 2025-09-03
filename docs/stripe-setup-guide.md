# Stripe Integration Setup Guide

This guide walks you through setting up Stripe payments for CalcForge.

## Prerequisites

1. **Stripe Account**: Create a free account at [stripe.com](https://stripe.com)
2. **Next.js App**: This guide assumes you have CalcForge running locally

## Step 1: Stripe Dashboard Setup

### Create Products & Prices
1. Go to Stripe Dashboard → Products
2. Create two products:

**Product 1: CalcForge Pro**
- Name: `CalcForge Pro`
- Description: `Professional calculator generation with advanced features`
- Create a recurring price: `$9.99/month`
- Copy the Price ID (starts with `price_`)

**Product 2: CalcForge Enterprise**
- Name: `CalcForge Enterprise`  
- Description: `Enterprise calculator generation with unlimited features`
- Create a recurring price: `$29.99/month`
- Copy the Price ID (starts with `price_`)

### Webhooks Setup
1. Go to Developers → Webhooks
2. Create endpoint: `https://yourdomain.com/api/stripe/webhook`
3. Select these events:
   - `checkout.session.completed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
4. Copy the webhook secret (starts with `whsec_`)

## Step 2: Environment Variables

Update your `.env.local` file:

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_PRO_PRICE_ID=price_1234567890abcdef
STRIPE_ENTERPRISE_PRICE_ID=price_0987654321fedcba
STRIPE_WEBHOOK_SECRET=whsec_...
```

## Step 3: Database Setup

Run the SQL migration in your Supabase SQL editor:
```bash
# Copy and paste the contents of docs/supabase-subscription-migration.sql
```

This will:
- Add subscription columns to the users table
- Create usage tracking tables
- Set up RLS policies
- Create helper functions

## Step 4: Test the Integration

### Test Mode (Development)
1. Use Stripe test keys (start with `sk_test_` and `pk_test_`)
2. Test card: `4242 4242 4242 4242` (Visa)
3. Expiry: Any future date
4. CVC: Any 3 digits

### Test Flow
1. Start your app: `npm run dev`
2. Go to `/pricing`
3. Click "Subscribe to Pro"
4. Use test card details
5. Complete checkout
6. Verify webhook receipt in Stripe Dashboard
7. Check user record updated in Supabase

## Step 5: Production Setup

### Switch to Live Mode
1. Get live API keys from Stripe Dashboard (toggle to "Live")
2. Update environment variables in production
3. Update webhook endpoint to production URL
4. Test with real payment methods

### Security Checklist
- [ ] Webhook secret properly configured
- [ ] API keys stored securely (not in code)
- [ ] HTTPS enabled in production
- [ ] Database RLS policies active
- [ ] Error handling for failed payments

## Features Included

### Subscription Management
- ✅ Multiple pricing tiers (Free, Pro, Enterprise)
- ✅ Monthly billing cycles
- ✅ Automatic renewal
- ✅ Usage limits enforcement
- ✅ Customer portal for billing management

### Usage Tracking
- ✅ AI generation limits per tier
- ✅ Calculator storage limits
- ✅ Monthly usage reset
- ✅ Real-time usage display

### User Experience
- ✅ Pricing page with tier comparison
- ✅ Billing dashboard with usage stats
- ✅ Success/error handling
- ✅ Upgrade/downgrade flows

## Customization

### Modify Pricing Tiers
Edit `src/lib/stripe.ts`:
- Change prices, limits, features
- Add/remove tiers
- Update Stripe Price IDs

### Add Features
- Yearly billing discounts
- Enterprise custom pricing
- Team/organization billing
- Usage-based pricing

## Support

- **Stripe Documentation**: [docs.stripe.com](https://docs.stripe.com)
- **Test Your Integration**: [Stripe CLI](https://stripe.com/docs/stripe-cli)
- **Webhook Testing**: Use `stripe listen` for local development

## Common Issues

### Webhook Not Receiving
- Check webhook URL is correct
- Verify events are selected
- Test with `stripe listen --forward-to localhost:3000/api/stripe/webhook`

### Database Connection Issues
- Verify Supabase credentials
- Check RLS policies are active
- Ensure service role key has proper permissions

### CORS Errors
- Check API routes are properly configured
- Verify environment variables are loaded
- Ensure proper middleware setup