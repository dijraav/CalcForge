# Title: <sharp name you'll remember>
Date: YYYY-MM-DD
Scope: app/ | backend/ | infra/
Tags: [auth, nextjs, db, typescript]  <!-- 3-5 tags only -->

## Problem (1–2 lines)
What broke or what you wanted.

## Prompt I used (copy-paste)
```
<your Claude prompt here — keep it raw>
```

## What Claude changed (diffstat + bullets)
- Files: pages/api/login.ts, lib/auth.ts
- Moves: extract `validateSession()` into lib/auth.ts  
- Added: Zod schema for payload

## Before → After (tiny, surgical)
**Before**
```ts
// 2-6 lines max that show the mistake
```

**After**
```ts
// 2-6 lines max that show the fix
```

## Why it worked (1 paragraph)
Your own words: the concept you "unlocked."

## Mini-prompt to reuse (copy-paste)
```
Act as senior TS + Next.js reviewer. Point out input validation gaps and propose a 3-file refactor. Return changes as unified patch with comments, no extra prose.
```

## Gotchas
e.g., This breaks SSR if cookie not set. Guard getServerSideProps.

## Commit(s)
- abc1234 chore(auth): validate payload with Zod [AI]