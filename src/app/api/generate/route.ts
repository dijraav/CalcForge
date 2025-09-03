import { NextRequest, NextResponse } from 'next/server'
import { generateCalculator, CalculatorConfig } from '@/lib/calculator-generator'
import { createServerClient } from '@/lib/supabase'
import { canUserPerformAction } from '@/lib/stripe-server'
import { PRICING_TIERS, type PricingTier } from '@/lib/stripe'
import { cookies } from 'next/headers'

// Mock calculator for testing when OpenAI quota is exceeded
function createMockCalculator(prompt: string): CalculatorConfig {
  const lowerPrompt = prompt.toLowerCase()
  
  if (lowerPrompt.includes('bmi') || lowerPrompt.includes('body mass')) {
    return {
      title: "BMI Calculator",
      description: "Calculate your Body Mass Index based on height and weight",
      inputFields: [
        {
          name: "weight",
          label: "Weight (kg)",
          type: "number",
          required: true,
          placeholder: "70",
          defaultValue: 70
        },
        {
          name: "height",
          label: "Height (cm)",
          type: "number",
          required: true,
          placeholder: "175",
          defaultValue: 175
        }
      ],
      outputFields: [
        {
          name: "bmi",
          label: "BMI",
          type: "number"
        },
        {
          name: "category",
          label: "Category",
          type: "text"
        }
      ],
      logic: "function calculate(inputs) { try { const bmi = inputs.weight / Math.pow(inputs.height / 100, 2); const category = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese'; return { bmi: Math.round(bmi * 10) / 10, category }; } catch (error) { return { bmi: 0, category: 'Error' }; } }",
      tags: ["health", "fitness", "bmi"]
    }
  }
  
  if (lowerPrompt.includes('tip')) {
    return {
      title: "Tip Calculator",
      description: "Calculate tip and split the bill among multiple people",
      inputFields: [
        {
          name: "billAmount",
          label: "Bill Amount ($)",
          type: "number",
          required: true,
          placeholder: "50",
          defaultValue: 50
        },
        {
          name: "tipPercentage",
          label: "Tip Percentage (%)",
          type: "number",
          required: true,
          placeholder: "18",
          defaultValue: 18
        },
        {
          name: "numberOfPeople",
          label: "Number of People",
          type: "number",
          required: true,
          placeholder: "4",
          defaultValue: 4
        }
      ],
      outputFields: [
        {
          name: "tipAmount",
          label: "Tip Amount",
          type: "currency"
        },
        {
          name: "totalAmount",
          label: "Total Amount",
          type: "currency"
        },
        {
          name: "perPerson",
          label: "Per Person",
          type: "currency"
        }
      ],
      logic: "function calculate(inputs) { try { const tip = inputs.billAmount * (inputs.tipPercentage / 100); const total = inputs.billAmount + tip; const perPerson = total / inputs.numberOfPeople; return { tipAmount: tip, totalAmount: total, perPerson }; } catch (error) { return { tipAmount: 0, totalAmount: 0, perPerson: 0 }; } }",
      tags: ["finance", "restaurant", "tip"]
    }
  }
  
  // Default calculator
  return {
    title: "Simple Calculator",
    description: "A basic calculator for testing purposes",
    inputFields: [
      {
        name: "number1",
        label: "First Number",
        type: "number",
        required: true,
        defaultValue: 10
      },
      {
        name: "number2",
        label: "Second Number",
        type: "number", 
        required: true,
        defaultValue: 5
      }
    ],
    outputFields: [
      {
        name: "sum",
        label: "Sum",
        type: "number"
      },
      {
        name: "product",
        label: "Product",
        type: "number"
      }
    ],
    logic: "function calculate(inputs) { try { return { sum: inputs.number1 + inputs.number2, product: inputs.number1 * inputs.number2 }; } catch (error) { return { sum: 0, product: 0 }; } }",
    tags: ["math", "basic"]
  }
}

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json()
    
    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      )
    }

    // Check user authentication and usage limits
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get user subscription and usage data
    const { data: userData } = await supabase
      .from('users')
      .select('subscription_tier')
      .eq('id', user.id)
      .single();

    const userTier = (userData?.subscription_tier as PricingTier) || 'FREE';

    // Get current usage
    const { data: usageData } = await supabase
      .rpc('get_user_current_usage', { user_uuid: user.id });

    const currentUsage = usageData && usageData.length > 0 ? usageData[0] : {
      calculators_created: 0,
      ai_generations_used: 0,
      calculators_saved: 0
    };

    // Check if user can generate calculator
    if (!canUserPerformAction(userTier, currentUsage, 'generate_calculator')) {
      const tierLimits = PRICING_TIERS[userTier];
      return NextResponse.json(
        { 
          error: `Generation limit reached. You've used ${currentUsage.ai_generations_used}/${tierLimits.aiGenerations} generations this month. Upgrade your plan for more generations.`,
          limitReached: true,
          currentUsage: currentUsage.ai_generations_used,
          limit: tierLimits.aiGenerations,
          tier: userTier
        },
        { status: 402 } // Payment Required
      )
    }

    try {
      // Try Groq first
      const calculator = await generateCalculator(prompt)
      
      // Increment usage counter on successful generation
      await supabase.rpc('increment_user_usage', {
        user_uuid: user.id,
        usage_type: 'generation',
        increment_by: 1
      });

      return NextResponse.json(calculator)
    } catch (error: any) {
      console.log('Groq failed, using mock calculator:', error.message)
      
      // If Groq fails (quota/billing/auth), use mock calculator
      if (error.message?.includes('quota') || 
          error.message?.includes('billing') || 
          error.message?.includes('credits') ||
          error.message?.includes('authentication') ||
          error.message?.includes('invalid') ||
          error.message?.includes('API key') ||
          error.status === 429 || 
          error.status === 401 ||
          error.status === 403) {
        console.log('Using mock calculator due to API issue')
        const mockCalculator = createMockCalculator(prompt)
        
        // Still increment usage for mock calculators
        await supabase.rpc('increment_user_usage', {
          user_uuid: user.id,
          usage_type: 'generation',
          increment_by: 1
        });

        return NextResponse.json(mockCalculator)
      }
      
      throw error
    }
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json(
      { error: 'Failed to generate calculator' },
      { status: 500 }
    )
  }
}