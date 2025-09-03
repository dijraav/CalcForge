# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
# Development
npm run dev          # Start development server on localhost:3000
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint

# Key development workflow
npm run dev          # Main command for development
```

## Architecture Overview

### Core Concept
CalcForge is an AI-powered calculator generator where users describe calculators in natural language and get functional, interactive calculators. Built as a Next.js SaaS platform with real-time collaboration features.

### AI Calculator Generation Flow
1. **User Input**: Natural language prompt (e.g., "BMI calculator")
2. **AI Processing**: Groq API (Llama 3.1) converts prompt to structured calculator config
3. **Calculator Config**: Generates `CalculatorConfig` with input fields, output fields, and JavaScript logic
4. **Dynamic Execution**: `executeCalculatorLogic()` runs the AI-generated JavaScript safely
5. **UI Rendering**: `CalculatorDisplay` component renders interactive calculator

### Key Architecture Components

**Calculator Generation System** (`src/lib/calculator-generator.ts`):
- `CalculatorConfig` interface defines calculator structure
- `generateCalculator()` calls Groq API with structured prompts
- `executeCalculatorLogic()` safely executes AI-generated JavaScript functions
- Fallback system uses mock calculators when AI API fails

**Authentication & Data Layer**:
- Supabase for auth, database, and real-time features
- `AuthContext` provides app-wide auth state
- Database schema supports users, calculators, and saved_calculators tables
- Row Level Security (RLS) policies control data access

**UI Architecture**:
- `HomePage` component handles calculator browsing and generation
- `CalculatorDisplay` component renders interactive calculators
- Modal system for auth (`AuthModal`) and sharing (`ShareModal`)
- Custom UI components in `src/components/ui/`

### Critical Data Flow
1. **Calculator Creation**: User prompt → AI API → CalculatorConfig → Database → UI
2. **Calculator Usage**: Input changes → JavaScript execution → Real-time results
3. **Sharing**: Calculator → QR code generation → Shareable URLs
4. **Persistence**: User authentication → Save to database → Real-time sync

### Environment Setup Requirements

Required environment variables (see `.env.example`):
- `GROQ_API_KEY`: Free Groq API key from console.groq.com
- `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase project credentials
- `SUPABASE_SERVICE_ROLE_KEY`: For server-side database operations

### API Routes
- `/api/generate`: Handles AI calculator generation with fallback to mock calculators
- Dynamic calculator pages: `/calculator/[id]` for sharing individual calculators

### Key Implementation Notes

**AI Integration**:
- Groq API provides free, fast inference with Llama 3.1
- Structured prompts ensure JSON-only responses
- Response cleaning handles markdown code blocks and extra text
- Mock calculator fallback ensures app works without API keys

**Calculator Logic Execution**:
- AI generates complete JavaScript functions as strings
- `new Function()` creates executable functions from AI-generated logic
- Safe execution environment with error handling
- Real-time calculation updates on input changes

**State Management**:
- React Context for authentication state
- Local state for calculator inputs/outputs with real-time updates
- Supabase real-time subscriptions for collaborative features

This architecture enables rapid AI-powered calculator creation while maintaining security, performance, and user experience.