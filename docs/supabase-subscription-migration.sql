-- Subscription and billing tables for CalcForge
-- Run this in your Supabase SQL editor

-- Add subscription columns to existing users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'FREE' CHECK (subscription_tier IN ('FREE', 'PRO', 'ENTERPRISE')),
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT,
ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'active' CHECK (subscription_status IN ('active', 'canceled', 'past_due', 'incomplete', 'trialing')),
ADD COLUMN IF NOT EXISTS current_period_start TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Create usage tracking table
CREATE TABLE IF NOT EXISTS user_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  month_year TEXT NOT NULL, -- format: 'YYYY-MM'
  calculators_created INTEGER DEFAULT 0,
  ai_generations_used INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, month_year)
);

-- Create billing events table for audit trail
CREATE TABLE IF NOT EXISTS billing_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  stripe_event_id TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  subscription_id TEXT,
  customer_id TEXT,
  amount INTEGER, -- in cents
  currency TEXT DEFAULT 'usd',
  status TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE user_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE billing_events ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user_usage
CREATE POLICY "Users can view own usage" ON user_usage
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own usage" ON user_usage
  FOR ALL USING (auth.uid() = user_id);

-- Create RLS policies for billing_events (admin only for now)
CREATE POLICY "Users can view own billing events" ON billing_events
  FOR SELECT USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_usage_user_month ON user_usage(user_id, month_year);
CREATE INDEX IF NOT EXISTS idx_users_stripe_customer ON users(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_users_stripe_subscription ON users(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_billing_events_user ON billing_events(user_id);
CREATE INDEX IF NOT EXISTS idx_billing_events_stripe_event ON billing_events(stripe_event_id);

-- Function to get current month's usage
CREATE OR REPLACE FUNCTION get_user_current_usage(user_uuid UUID)
RETURNS TABLE (
  calculators_created INTEGER,
  ai_generations_used INTEGER,
  calculators_saved INTEGER
) AS $$
DECLARE
  current_month TEXT := TO_CHAR(NOW(), 'YYYY-MM');
BEGIN
  RETURN QUERY
  SELECT 
    COALESCE(uu.calculators_created, 0) as calculators_created,
    COALESCE(uu.ai_generations_used, 0) as ai_generations_used,
    COALESCE((SELECT COUNT(*)::INTEGER FROM saved_calculators WHERE user_id = user_uuid), 0) as calculators_saved
  FROM user_usage uu
  WHERE uu.user_id = user_uuid AND uu.month_year = current_month
  UNION ALL
  SELECT 0, 0, COALESCE((SELECT COUNT(*)::INTEGER FROM saved_calculators WHERE user_id = user_uuid), 0)
  WHERE NOT EXISTS (
    SELECT 1 FROM user_usage WHERE user_id = user_uuid AND month_year = current_month
  )
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment usage
CREATE OR REPLACE FUNCTION increment_user_usage(
  user_uuid UUID,
  usage_type TEXT,
  increment_by INTEGER DEFAULT 1
)
RETURNS VOID AS $$
DECLARE
  current_month TEXT := TO_CHAR(NOW(), 'YYYY-MM');
BEGIN
  -- Insert or update usage for current month
  IF usage_type = 'calculator' THEN
    INSERT INTO user_usage (user_id, month_year, calculators_created, ai_generations_used)
    VALUES (user_uuid, current_month, increment_by, 0)
    ON CONFLICT (user_id, month_year)
    DO UPDATE SET 
      calculators_created = user_usage.calculators_created + increment_by,
      updated_at = NOW();
  ELSIF usage_type = 'generation' THEN
    INSERT INTO user_usage (user_id, month_year, calculators_created, ai_generations_used)
    VALUES (user_uuid, current_month, 0, increment_by)
    ON CONFLICT (user_id, month_year)
    DO UPDATE SET 
      ai_generations_used = user_usage.ai_generations_used + increment_by,
      updated_at = NOW();
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update trigger for users table
CREATE OR REPLACE FUNCTION update_users_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at_trigger
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_users_updated_at();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON user_usage TO authenticated;
GRANT ALL ON billing_events TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_current_usage TO authenticated;
GRANT EXECUTE ON FUNCTION increment_user_usage TO authenticated;