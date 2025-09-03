'use client'

import React, { useState, useEffect } from 'react'
import { InputField, OutputField, executeCalculatorLogic } from '@/lib/calculator-generator'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Share2, Save, Calculator, Check, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import ShareModal from '@/components/ShareModal'
import { generateShareableURL } from '@/lib/sharing'

interface CalculatorDisplayProps {
  title: string
  description: string
  inputFields: InputField[]
  outputFields: OutputField[]
  logic: string
  tags?: string[]
  calculatorId?: string | null
  onSave?: (inputValues: Record<string, any>) => void
}

export function CalculatorDisplay({
  title,
  description,
  inputFields,
  outputFields,
  logic,
  tags = [],
  calculatorId,
  onSave
}: CalculatorDisplayProps) {
  const [inputs, setInputs] = useState<Record<string, any>>({})
  const [outputs, setOutputs] = useState<Record<string, any>>({})
  const [isCalculating, setIsCalculating] = useState(false)
  const [isShareModalOpen, setIsShareModalOpen] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [saveMessage, setSaveMessage] = useState('')
  const { user } = useAuth()

  // Initialize inputs with default values
  useEffect(() => {
    const initialInputs: Record<string, any> = {}
    inputFields.forEach(field => {
      if (field.defaultValue !== undefined) {
        initialInputs[field.name] = field.defaultValue
      }
    })
    setInputs(initialInputs)
  }, [inputFields])

  // Auto-calculate when inputs change
  useEffect(() => {
    if (Object.keys(inputs).length > 0) {
      calculateResults()
    }
  }, [inputs])

  // Set up share URL
  useEffect(() => {
    if (calculatorId) {
      setShareUrl(generateShareableURL(calculatorId))
    } else {
      // For generated calculators without ID, we can use current URL
      setShareUrl(window.location.href)
    }
  }, [calculatorId])

  const calculateResults = async () => {
    setIsCalculating(true)
    try {
      const results = executeCalculatorLogic(logic, inputs)
      setOutputs(results)
    } catch (error) {
      console.error('Calculation error:', error)
      setOutputs({ error: 'Calculation failed' })
    } finally {
      setIsCalculating(false)
    }
  }

  const handleInputChange = (fieldName: string, value: any) => {
    setInputs(prev => ({
      ...prev,
      [fieldName]: value
    }))
  }

  const handleSave = async () => {
    if (!user) {
      setSaveStatus('error')
      setSaveMessage('Please sign in to save calculators')
      setTimeout(() => setSaveStatus('idle'), 3000)
      return
    }

    if (onSave) {
      setSaveStatus('saving')
      try {
        onSave(inputs)
        setSaveStatus('saved')
        setSaveMessage('Calculator saved successfully!')
        setTimeout(() => setSaveStatus('idle'), 3000)
      } catch (error) {
        setSaveStatus('error')
        setSaveMessage('Failed to save calculator')
        setTimeout(() => setSaveStatus('idle'), 3000)
      }
    } else if (calculatorId && user) {
      setSaveStatus('saving')
      try {
        await supabase
          .from('saved_calculators')
          .upsert({
            user_id: user.id,
            calculator_id: calculatorId,
            input_values: inputs
          })
        
        setSaveStatus('saved')
        setSaveMessage('Calculator saved to your account!')
        setTimeout(() => setSaveStatus('idle'), 3000)
      } catch (error) {
        console.error('Error saving calculator:', error)
        setSaveStatus('error')
        setSaveMessage('Failed to save calculator. Please try again.')
        setTimeout(() => setSaveStatus('idle'), 3000)
      }
    } else if (user && !calculatorId) {
      setSaveStatus('error')
      setSaveMessage('Unable to save: Calculator ID not found. Please try regenerating the calculator.')
      setTimeout(() => setSaveStatus('idle'), 3000)
    }
  }

  const handleShare = () => {
    setIsShareModalOpen(true)
  }

  const formatOutput = (value: any, field: OutputField) => {
    if (value === undefined || value === null) return '-'
    
    switch (field.type) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD'
        }).format(Number(value) || 0)
      case 'percentage':
        return `${Number(value || 0).toFixed(2)}%`
      case 'number':
        return Number(value || 0).toLocaleString()
      default:
        return String(value)
    }
  }

  const renderInputField = (field: InputField) => {
    const value = inputs[field.name] ?? ''

    switch (field.type) {
      case 'select':
        return (
          <Select onValueChange={(val) => handleInputChange(field.name, val)}>
            <SelectTrigger>
              <SelectValue placeholder={field.placeholder || `Select ${field.label}`} />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map(option => (
                <SelectItem key={option} value={option}>{option}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )
      case 'checkbox':
        return (
          <div className="flex items-center space-x-2">
            <Checkbox
              id={field.name}
              checked={Boolean(value)}
              onCheckedChange={(checked) => handleInputChange(field.name, checked)}
            />
            <label htmlFor={field.name} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              {field.label}
            </label>
          </div>
        )
      default:
        return (
          <Input
            type={field.type}
            value={value}
            onChange={(e) => handleInputChange(field.name, field.type === 'number' ? parseFloat(e.target.value) || 0 : e.target.value)}
            placeholder={field.placeholder}
            required={field.required}
          />
        )
    }
  }

  return (
    <>
      <Card className="w-full max-w-4xl mx-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="w-5 h-5" />
                {title}
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
            <div className="flex gap-2">
              {user && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleSave}
                  disabled={saveStatus === 'saving'}
                  className={`transition-all ${
                    saveStatus === 'saved' ? 'border-green-500 text-green-600 bg-green-50' :
                    saveStatus === 'error' ? 'border-red-500 text-red-600 bg-red-50' :
                    'hover:bg-gray-50'
                  }`}
                >
                  {saveStatus === 'saving' ? (
                    <>
                      <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin mr-2" />
                      Saving...
                    </>
                  ) : saveStatus === 'saved' ? (
                    <>
                      <Check className="w-4 h-4 mr-2 text-green-600" />
                      Saved!
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save
                    </>
                  )}
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>
          </div>
          {tags.length > 0 && (
            <div className="flex gap-1 flex-wrap">
              {tags.map(tag => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardHeader>
        
        {/* Toast Notification */}
        {saveStatus !== 'idle' && (
          <div className={`mx-6 mb-4 p-3 rounded-lg border transition-all ${
            saveStatus === 'saved' ? 'bg-green-50 border-green-200 text-green-800' :
            saveStatus === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
            'bg-blue-50 border-blue-200 text-blue-800'
          }`}>
            <div className="flex items-center">
              {saveStatus === 'saving' ? (
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mr-3" />
              ) : saveStatus === 'saved' ? (
                <Check className="w-4 h-4 mr-3 text-green-600" />
              ) : (
                <X className="w-4 h-4 mr-3 text-red-600" />
              )}
              <span className="text-sm font-medium">{saveMessage}</span>
            </div>
          </div>
        )}
        
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input Fields */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Inputs</h3>
              {inputFields.map(field => (
                <div key={field.name} className="space-y-2">
                  {field.type !== 'checkbox' && (
                    <label className="text-sm font-medium">
                      {field.label}
                      {field.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                  )}
                  {renderInputField(field)}
                </div>
              ))}
            </div>

            {/* Output Fields */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Results</h3>
              {isCalculating ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="text-sm text-muted-foreground mt-2">Calculating...</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {outputFields.map(field => (
                    <div key={field.name} className="p-3 bg-muted rounded-lg">
                      <div className="text-sm font-medium text-muted-foreground">
                        {field.label}
                      </div>
                      <div className="text-xl font-bold">
                        {formatOutput(outputs[field.name], field)}
                      </div>
                    </div>
                  ))}
                  {outputs.error && (
                    <div className="p-3 bg-destructive/10 text-destructive rounded-lg">
                      {outputs.error}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        title={title}
        description={description}
        shareUrl={shareUrl}
      />
    </>
  )
}