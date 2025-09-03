import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase';
import { cookies } from 'next/headers';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    
    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user subscription data
    const { data: userData, error: subscriptionError } = await supabase
      .from('users')
      .select(`
        subscription_tier,
        subscription_status,
        stripe_customer_id,
        stripe_subscription_id,
        current_period_start,
        current_period_end,
        cancel_at_period_end
      `)
      .eq('id', user.id)
      .single();

    if (subscriptionError) {
      console.error('Error fetching subscription:', subscriptionError);
      return NextResponse.json({ error: 'Failed to fetch subscription' }, { status: 500 });
    }

    // Get user usage data using the stored procedure
    const { data: usageData, error: usageError } = await supabase
      .rpc('get_user_current_usage', { user_uuid: user.id });

    if (usageError) {
      console.error('Error fetching usage:', usageError);
      return NextResponse.json({ error: 'Failed to fetch usage' }, { status: 500 });
    }

    const usage = usageData && usageData.length > 0 ? usageData[0] : {
      calculators_created: 0,
      ai_generations_used: 0,
      calculators_saved: 0
    };

    return NextResponse.json({
      subscription: userData,
      usage: usage
    });

  } catch (error) {
    console.error('Error in billing API:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}