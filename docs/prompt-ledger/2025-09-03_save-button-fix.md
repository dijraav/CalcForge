# Title: Save Button Fix - Calculator ID Missing
Date: 2025-09-03
Scope: components/ | database/
Tags: [react, supabase, state-management, typescript, debugging]

## Problem (1–2 lines)
Save button showed "Unable to save: Calculator ID not found" after generating calculators. Database insertion was failing with empty error `{}`, preventing proper calculator ID storage.

## Prompt I used
```
The save button is still not working. I am unable to save, because the app I generated expects that it has a Calculator ID: Here's the error message: Unable to save: Calculator ID not found. Please try regenerating the calculator.
```

## What Claude changed (diffstat + bullets)
- Files: HomePage.tsx, CalculatorDisplay.tsx, layout.tsx
- Added: calculatorId state management in HomePage
- Added: debugging for database insertion process  
- Added: suppressHydrationWarning for browser extension conflicts
- Fixed: TypeScript prop types for calculatorId (string | null)

## Before → After (tiny, surgical)
**Before**
```tsx
// HomePage.tsx - No calculatorId tracking
const [currentCalculator, setCurrentCalculator] = useState<CalculatorConfig | null>(null)

// CalculatorDisplay.tsx - Missing calculatorId prop
<CalculatorDisplay
  title={currentCalculator.title}
  // ... other props but no calculatorId
/>
```

**After**
```tsx
// HomePage.tsx - Added calculatorId state
const [currentCalculatorId, setCurrentCalculatorId] = useState<string | null>(null)
if (savedCalculator) {
  setCurrentCalculatorId(savedCalculator.id) // Store ID after DB save
}

// CalculatorDisplay.tsx - Pass calculatorId prop
<CalculatorDisplay
  calculatorId={currentCalculatorId}
  // ... other props
/>
```

## Why it worked
The save logic required a calculatorId to know which calculator to save user input values for, but the HomePage wasn't tracking or passing this ID. The root cause was database tables didn't exist (empty error `{}`), so insertion failed silently and no ID was generated. Added proper state management to track calculatorId through the component lifecycle and enhanced error handling to catch database setup issues.

## Mini-prompt to reuse
```
Debug React component state flow. Show the state update chain: trigger → useState → re-render. Identify missing state variables, prop passing issues, or database ID tracking. Return minimal state management fix with TypeScript types.
```

## Gotchas
- Database tables must exist in Supabase before calculator insertion works
- suppressHydrationWarning needed for browser extensions (Grammarly) that modify DOM
- calculatorId can be null during initial load, requires proper TypeScript typing
- Empty error objects `{}` from Supabase usually mean table doesn't exist

## Commit(s)
- Pending: fix(database): add calculator ID state management and debug logging [AI]