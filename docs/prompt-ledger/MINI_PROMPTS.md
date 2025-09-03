# Mini-Prompts Library

Reusable prompt patterns that compound your edge. Use these as starting points for specific fixes.

## React/Next.js

### "Component State Debug"
```
Debug this React component's state flow. Show the state update chain: trigger → useState → re-render. Identify stale closures, missing dependencies, or timing issues. Return minimal fix with explanation.
```

### "TypeScript Props Fix"
```
Fix TypeScript prop types and interfaces. Make props strict, add proper optional markers, and handle null/undefined cases. Return only the type definitions and prop usage changes.
```

### "SSR Hydration Fix"
```
Fix hydration mismatch. Check server/client differences: environment variables, browser APIs, Date/Math.random, or browser extensions. Return suppressHydrationWarning placement and guards.
```

## Database/API

### "Supabase RLS Debug"
```
Debug Supabase Row Level Security policies. Check auth.uid() access, policy conditions, and table permissions. Show the failing query and corrected policy with minimal SQL.
```

### "API Error Handling"
```
Add proper error handling to this API route. Include input validation, database error catching, and proper HTTP status codes. Return try-catch blocks and error responses only.
```

### "Database Schema Fix"
```
Review this database schema for foreign key issues, missing constraints, or type mismatches. Return CREATE/ALTER statements with comments explaining the fixes.
```

## UI/UX Patterns

### "Modal Design System"
```
Convert this modal to use modern design patterns: backdrop blur, proper z-index, focus trap, and responsive layout. Return only the CSS/Tailwind classes and structure changes.
```

### "Form Validation Pattern"
```
Add client-side validation with visual feedback states. Include loading, error, success states with proper accessibility. Return form state management and validation logic only.
```

### "Loading States Pattern"
```
Add proper loading states with skeleton screens or spinners. Include optimistic updates and error boundaries. Return loading component and state management changes.
```

## Developer Experience

### "Patch-Only Refactor"
```
Return ONLY a unified patch. Target the smallest change that fixes the issue. No extra commentary. If you need to create files, include them in the patch with full paths.
```

### "Explain Like I Debug"
```
Explain the failure chain: trigger → function → file → line. Then show the smallest fix. Max 120 words + code. Focus on the mental model, not implementation details.
```

### "Security Sweep"
```
Threat-model this code: auth bypass, input validation, secret leakage, SSRF, path traversal. Suggest minimal changes with secure code patterns. Priority order by risk.
```

## Code Quality

### "Performance Bottleneck"
```
Profile this code for performance issues: unnecessary re-renders, expensive calculations, memory leaks, or bundle size. Return specific optimizations with before/after metrics.
```

### "Dependency Audit"
```
Review dependencies for: security vulnerabilities, bundle size impact, maintenance status, and alternatives. Return upgrade/replace recommendations with justification.
```

### "Error Boundary Pattern"
```
Add React error boundaries with proper fallback UI and error reporting. Include development vs production behavior. Return error boundary component and placement strategy.
```

## Usage Examples

### Quick Fix Flow
```bash
# Stage your changes
git add .

# Capture the AI session
./scripts/ai-commit database-save-fix

# Paste your prompt, fills out template
# Edit the generated file with before/after snippets
# Commit with conventional format
git commit -m "fix(database): add calculator ID state management [AI]"
```

### Finding Past Solutions
```bash
# Search by tag
grep -r "database\|supabase" docs/prompt-ledger/

# Search by problem type  
grep -r "hydration\|ssr" docs/prompt-ledger/

# Find specific pattern
grep -r "Modal Design System" docs/prompt-ledger/
```