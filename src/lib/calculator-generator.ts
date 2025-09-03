import Groq from 'groq-sdk'

export interface InputField {
  name: string
  label: string
  type: 'number' | 'text' | 'select' | 'checkbox'
  required: boolean
  placeholder?: string
  options?: string[] // for select type
  defaultValue?: string | number | boolean
}

export interface OutputField {
  name: string
  label: string
  type: 'number' | 'text' | 'currency' | 'percentage'
  format?: string
}

export interface CalculatorConfig {
  title: string
  description: string
  inputFields: InputField[]
  outputFields: OutputField[]
  logic: string // JavaScript function as string
  tags: string[]
}

const CALCULATOR_GENERATION_PROMPT = `
You are an expert calculator generator. Given a user's natural language description, create a functional calculator configuration.

CRITICAL: Return ONLY valid JSON with no additional text, explanations, or formatting. Do not include markdown code blocks or any other text.

Return a JSON object with this exact structure:
{
  "title": "Calculator Title",
  "description": "Brief description of what this calculator does",
  "inputFields": [
    {
      "name": "fieldName",
      "label": "Display Label",
      "type": "number|text|select|checkbox",
      "required": true|false,
      "placeholder": "Optional placeholder text",
      "options": ["option1", "option2"],
      "defaultValue": "default value if any"
    }
  ],
  "outputFields": [
    {
      "name": "outputName",
      "label": "Output Label", 
      "type": "number|text|currency|percentage",
      "format": "Optional format string"
    }
  ],
  "logic": "function calculate(inputs) { /* JavaScript logic here */ return { outputName: result }; }",
  "tags": ["tag1", "tag2", "tag3"]
}

Requirements:
1. Return ONLY the JSON object, no other text
2. The logic must be a complete JavaScript function that takes an 'inputs' object and returns an object with output values
3. Use proper variable names (camelCase)
4. Include error handling in the logic
5. Make realistic assumptions for missing details
6. Add 2-4 relevant tags for categorization
7. Keep descriptions concise but informative
8. Ensure the logic handles edge cases (division by zero, negative values, etc.)

Additional requirements:
- For BMI calculators, use height in centimeters (cm) not meters to match user expectations
- For weight/height calculators, add helper text in labels like "Height (cm)" or "Weight (kg)"
- Make input fields user-friendly with common units people actually use

Generate the calculator for this request:
`

export async function generateCalculator(prompt: string): Promise<CalculatorConfig> {
  const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
  })

  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [
        {
          role: 'system',
          content: CALCULATOR_GENERATION_PROMPT
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.1,
      max_tokens: 2000,
    })

    const response = completion.choices[0]?.message?.content
    if (!response) {
      throw new Error('No response from Groq')
    }

    console.log('Raw Groq response:', response)

    // Clean the response to extract JSON
    let cleanedResponse = response.trim()
    
    // Remove markdown code blocks if present
    cleanedResponse = cleanedResponse.replace(/```json\s*/gi, '').replace(/```\s*$/gi, '')
    
    // Find JSON object in response (look for { at start)
    const jsonStart = cleanedResponse.indexOf('{')
    const jsonEnd = cleanedResponse.lastIndexOf('}')
    
    if (jsonStart === -1 || jsonEnd === -1) {
      throw new Error('No valid JSON found in response')
    }
    
    const jsonString = cleanedResponse.substring(jsonStart, jsonEnd + 1)

    // Parse the JSON response
    const calculatorConfig = JSON.parse(jsonString) as CalculatorConfig

    // Validate the structure
    if (!calculatorConfig.title || !calculatorConfig.inputFields || !calculatorConfig.outputFields || !calculatorConfig.logic) {
      throw new Error('Invalid calculator configuration received from Groq')
    }

    return calculatorConfig
  } catch (error) {
    console.error('Error generating calculator:', error)
    throw new Error('Failed to generate calculator. Please try again.')
  }
}

export function executeCalculatorLogic(logic: string, inputs: Record<string, any>): Record<string, any> {
  try {
    console.log('Executing logic with inputs:', inputs)
    console.log('Logic:', logic)
    
    // Create a safe execution environment
    // The logic is already a complete function, so we need to execute it differently
    const func = new Function('return ' + logic)()
    const result = func(inputs) || {}
    
    console.log('Calculation result:', result)
    return result
  } catch (error) {
    console.error('Error executing calculator logic:', error)
    return { error: 'Calculation error' }
  }
}