import { notFound } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { CalculatorDisplay } from '@/components/CalculatorDisplay'
import { CalculatorConfig } from '@/lib/calculator-generator'

interface CalculatorPageProps {
  params: Promise<{
    id: string
  }>
}

async function getCalculator(id: string) {
  const { data: calculator, error } = await supabase
    .from('calculators')
    .select('*')
    .eq('id', id)
    .eq('is_public', true)
    .single()

  if (error || !calculator) {
    return null
  }

  return calculator
}

export default async function CalculatorPage({ params }: CalculatorPageProps) {
  const { id } = await params
  const calculator = await getCalculator(id)

  if (!calculator) {
    notFound()
  }

  // Increment usage count
  await supabase
    .from('calculators')
    .update({ usage_count: calculator.usage_count + 1 })
    .eq('id', calculator.id)

  const config: CalculatorConfig = {
    title: calculator.title,
    description: calculator.description,
    inputFields: calculator.input_fields,
    outputFields: calculator.outputs,
    logic: calculator.logic,
    tags: calculator.tags || []
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <CalculatorDisplay
          title={config.title}
          description={config.description}
          inputFields={config.inputFields}
          outputFields={config.outputFields}
          logic={config.logic}
          tags={config.tags}
          calculatorId={calculator.id}
        />
      </main>
    </div>
  )
}

export async function generateMetadata({ params }: CalculatorPageProps) {
  const { id } = await params
  const calculator = await getCalculator(id)

  if (!calculator) {
    return {
      title: 'Calculator Not Found',
    }
  }

  return {
    title: `${calculator.title} - CalcForge`,
    description: calculator.description,
    openGraph: {
      title: calculator.title,
      description: calculator.description,
      type: 'website',
    },
    twitter: {
      card: 'summary',
      title: calculator.title,
      description: calculator.description,
    },
  }
}