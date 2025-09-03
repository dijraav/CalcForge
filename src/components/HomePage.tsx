'use client'

import React, { useState, useEffect } from 'react'
import { Search, Plus, Calculator, TrendingUp, Clock, User, LogOut, Crown, CreditCard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CalculatorDisplay } from '@/components/CalculatorDisplay'
import { CalculatorConfig } from '@/lib/calculator-generator'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import AuthModal from '@/components/AuthModal'

interface StoredCalculator {
  id: string
  title: string
  description: string
  tags: string[]
  usage_count: number
  created_at: string
}

export default function HomePage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [currentCalculator, setCurrentCalculator] = useState<CalculatorConfig | null>(null)
  const [currentCalculatorId, setCurrentCalculatorId] = useState<string | null>(null)
  const [popularCalculators, setPopularCalculators] = useState<StoredCalculator[]>([])
  const [recentCalculators, setRecentCalculators] = useState<StoredCalculator[]>([])
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [viewMode, setViewMode] = useState<'browse' | 'calculator'>('browse')
  const { user, signOut } = useAuth()

  useEffect(() => {
    loadCalculators()
  }, [])

  const loadCalculators = async () => {
    try {
      const { data: popular } = await supabase
        .from('calculators')
        .select('id, title, description, tags, usage_count, created_at')
        .eq('is_public', true)
        .order('usage_count', { ascending: false })
        .limit(6)

      const { data: recent } = await supabase
        .from('calculators')
        .select('id, title, description, tags, usage_count, created_at')
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(6)

      if (popular) setPopularCalculators(popular)
      if (recent) setRecentCalculators(recent)
    } catch (error) {
      console.error('Error loading calculators:', error)
    }
  }

  const handleGenerateCalculator = async () => {
    if (!searchQuery.trim()) return

    setIsGenerating(true)
    try {
      // Call our API route instead of direct OpenAI
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: searchQuery }),
      })

      if (!response.ok) {
        if (response.status === 402) {
          // Payment required - usage limit reached
          const errorData = await response.json();
          alert(`${errorData.error} Please upgrade your plan to continue.`);
          // Optionally redirect to pricing page
          return;
        } else if (response.status === 401) {
          // Authentication required
          setIsAuthModalOpen(true);
          return;
        }
        throw new Error('Failed to generate calculator')
      }

      const calculator: CalculatorConfig = await response.json()
      setCurrentCalculator(calculator)
      setViewMode('calculator')
      
      // Save to database if public
      console.log('Attempting to save calculator to database...')
      const { data: savedCalculator, error: insertError } = await supabase
        .from('calculators')
        .insert({
          title: calculator.title,
          description: calculator.description,
          prompt: searchQuery,
          input_fields: calculator.inputFields,
          logic: calculator.logic,
          outputs: calculator.outputFields,
          tags: calculator.tags,
          creator_id: user?.id || null,
          is_public: true
        })
        .select()
        .single()

      if (insertError) {
        console.error('Database insertion error:', insertError)
      }

      if (savedCalculator) {
        console.log('Calculator saved successfully with ID:', savedCalculator.id)
        setCurrentCalculatorId(savedCalculator.id)
        const { error: updateError } = await supabase
          .from('calculators')
          .update({ usage_count: 1 })
          .eq('id', savedCalculator.id)
        
        if (updateError) {
          console.error('Usage count update error:', updateError)
        }
      } else {
        console.log('No calculator data returned from database insertion')
      }
    } catch (error) {
      console.error('Error generating calculator:', error)
      alert('Failed to generate calculator. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleLoadCalculator = async (calculatorId: string) => {
    try {
      const { data: calculator } = await supabase
        .from('calculators')
        .select('*')
        .eq('id', calculatorId)
        .single()

      if (calculator) {
        // Increment usage count
        await supabase
          .from('calculators')
          .update({ usage_count: calculator.usage_count + 1 })
          .eq('id', calculatorId)

        const config: CalculatorConfig = {
          title: calculator.title,
          description: calculator.description,
          inputFields: calculator.input_fields,
          outputFields: calculator.outputs,
          logic: calculator.logic,
          tags: calculator.tags || []
        }
        setCurrentCalculator(config)
        setCurrentCalculatorId(calculatorId)
        setViewMode('calculator')
      }
    } catch (error) {
      console.error('Error loading calculator:', error)
    }
  }

  const handleBackToBrowse = () => {
    setViewMode('browse')
    setCurrentCalculator(null)
    setCurrentCalculatorId(null)
  }

  if (viewMode === 'calculator' && currentCalculator) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <Button variant="ghost" onClick={handleBackToBrowse}>
                ← Back to Browse
              </Button>
              <div className="flex items-center space-x-4">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => window.location.href = '/pricing'}
                  className="flex items-center gap-2"
                >
                  <Crown className="w-4 h-4" />
                  Pricing
                </Button>
                {user ? (
                  <div className="flex items-center space-x-2">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => window.location.href = '/billing'}
                      className="flex items-center gap-2"
                    >
                      <CreditCard className="w-4 h-4" />
                      Billing
                    </Button>
                    <User className="w-4 h-4" />
                    <span className="text-sm">{user.email}</span>
                    <Button variant="ghost" size="sm" onClick={signOut}>
                      <LogOut className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <Button variant="outline" onClick={() => setIsAuthModalOpen(true)}>
                    Sign In
                  </Button>
                )}
              </div>
            </div>
          </div>
        </header>
        
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <CalculatorDisplay
            title={currentCalculator.title}
            description={currentCalculator.description}
            inputFields={currentCalculator.inputFields}
            outputFields={currentCalculator.outputFields}
            logic={currentCalculator.logic}
            tags={currentCalculator.tags}
            calculatorId={currentCalculatorId}
          />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Calculator className="w-8 h-8 text-blue-600 mr-2" />
              <h1 className="text-2xl font-bold text-gray-900">CalcForge</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => window.location.href = '/pricing'}
                className="flex items-center gap-2"
              >
                <Crown className="w-4 h-4" />
                Pricing
              </Button>
              {user ? (
                <div className="flex items-center space-x-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => window.location.href = '/billing'}
                    className="flex items-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    Billing
                  </Button>
                  <User className="w-4 h-4" />
                  <span className="text-sm">{user.email}</span>
                  <Button variant="ghost" size="sm" onClick={signOut}>
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <Button variant="outline" onClick={() => setIsAuthModalOpen(true)}>
                  Sign In
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Create Any Calculator in Seconds
          </h2>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Describe any calculator you need in plain English and get a working tool instantly. 
            From mortgage calculators to BMI trackers, we've got you covered.
          </p>
          
          {/* Search/Generate Form */}
          <div className="max-w-2xl mx-auto">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Try: &#39;compound interest calculator&#39; or &#39;tip calculator&#39;"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerateCalculator()}
                  className="pl-10 h-12 text-lg"
                />
              </div>
              <Button 
                onClick={handleGenerateCalculator}
                disabled={isGenerating || !searchQuery.trim()}
                size="lg"
                className="px-6"
              >
                {isGenerating ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Plus className="w-5 h-5" />
                )}
                {isGenerating ? 'Generating...' : 'Create'}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Popular & Recent Calculators */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Popular Calculators */}
          <div className="mb-12">
            <div className="flex items-center mb-6">
              <TrendingUp className="w-6 h-6 text-orange-500 mr-2" />
              <h3 className="text-2xl font-bold text-gray-900">Popular Calculators</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularCalculators.map(calculator => (
                <Card 
                  key={calculator.id} 
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => handleLoadCalculator(calculator.id)}
                >
                  <CardHeader>
                    <CardTitle className="text-lg">{calculator.title}</CardTitle>
                    <CardDescription>{calculator.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center">
                      <div className="flex gap-1 flex-wrap">
                        {calculator.tags?.slice(0, 2).map(tag => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <span className="text-sm text-gray-500">
                        {calculator.usage_count} uses
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Recent Calculators */}
          <div>
            <div className="flex items-center mb-6">
              <Clock className="w-6 h-6 text-green-500 mr-2" />
              <h3 className="text-2xl font-bold text-gray-900">Recently Created</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentCalculators.map(calculator => (
                <Card 
                  key={calculator.id}
                  className="hover:shadow-lg transition-shadow cursor-pointer"
                  onClick={() => handleLoadCalculator(calculator.id)}
                >
                  <CardHeader>
                    <CardTitle className="text-lg">{calculator.title}</CardTitle>
                    <CardDescription>{calculator.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex justify-between items-center">
                      <div className="flex gap-1 flex-wrap">
                        {calculator.tags?.slice(0, 2).map(tag => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                      <span className="text-sm text-gray-500">
                        {new Date(calculator.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      <AuthModal 
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  )
}