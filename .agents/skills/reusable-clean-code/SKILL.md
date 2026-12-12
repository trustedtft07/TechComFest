---
name: reusable-clean-code
description: >-
  Enforces reusable, zero-bloat, anti-slop engineering in this repository.
  Use before writing, editing, or reviewing TypeScript, React, Prisma, or API code
  to prevent duplicate helpers, empty/unused variables or functions, over-engineering,
  and AI slop comments.
---

# Reusable Clean Code & Anti-Slop Skill

Use this workflow on every coding task in this repository so code stays modular,
easy to read, free of throwaway symbols, and consistent across all three team members.

## 1. Search Before Writing (Mandatory Reuse Gate)

Before creating any new function, formatter, constant, schema, type, or UI component,
check the existing shared modules first:

- **Shared domain types:** `src/types/index.ts`
- **Shared formatters:** `src/lib/format.ts` (Rupiah, percentage, status labels)
- **Geolocation & radius math:** `src/lib/geo.ts` (`calculateDistanceMeters`, `checkProjectRadius`)
- **Reality Gap scoring:** `src/lib/reality-gap.ts` (`evaluateRealityGap`, `deriveVerificationStatus`)
- **Validation schemas:** `src/lib/validators.ts`
- **Auth & role guards:** `src/lib/auth.ts`
- **Database client:** `src/lib/db.ts`
- **Shared UI primitives:** `src/components/ui/`

Rules:
1. Never re-declare a local `formatRupiah`, status color map, date formatter, `fetch` wrapper, or duplicate DTO interface inside a page, component, or route handler if a shared module already provides it or should own it.
2. When a calculation, mapping, validation rule, or UI pattern is needed in 2 or more files, extract one parameterized helper into `src/lib/` or `src/components/` and import it everywhere.
3. Parameterize differences via arguments or lookup tables (`Record<Status, Meta>`) instead of copying blocks or writing `if/else` chains for each variant.

## 2. Zero Empty, Unused, or Throwaway Symbols

Every identifier in committed code must do real work:

- **No empty or stub functions:** Never leave `() => {}`, `async function handleSave() {}`, noop click handlers, or `// TODO: implement` stubs. If an action is not ready, do not render the control or omit the stub.
- **No unused imports, variables, or parameters:** Remove every unused declaration immediately. Never keep placeholder arguments (`_unused`) unless required by an external callback signature.
- **No write-only or single-pass trivial variables:** Do not assign `const result = fn(x); return result;` when `return fn(x);` is clearer. Only extract an intermediate variable if it eliminates a repeated expression or genuinely clarifies a multi-step calculation.
- **No redundant type aliases:** Reuse and compose existing types from `src/types/index.ts` or Prisma generated types with `Pick`, `Omit`, or shared DTOs.

## 3. Clean Structure & Readability

- **Guard clauses first:** Validate preconditions, auth, and error states at the top of a function and return early. Keep nesting shallow (at most 2-3 levels).
- **Single-purpose functions:** Keep functions concise and focused on one responsibility. Split long handlers into small, clearly named helpers instead of 150-line route or component blocks.
- **KISS / YAGNI:** Write direct functions and plain objects. Do not invent factories, abstract base classes, or wrapper layers that only wrap one implementation.
- **Natural naming:** Prefer concise domain names (`program`, `disbursementPct`, `alerts`) over verbose machine names (`programDataObjectItem`, `calculatedResultValue`).

## 4. Anti-Slop Comments & Security Hygiene

- **No obvious comments:** Never write comments that translate syntax (`// Loop through items`, `// Return response`, `// Initialize state`).
- **No decorative dividers or emojis:** Never add `// ===== ROUTES =====`, `// --- helpers ---`, or emoji inside code, logs, or docs.
- **Comment only the why:** Add a short 1-2 line comment only for non-obvious business invariants, edge cases, or technical constraints (for example why `Float` is used for Rupiah in Postgres).
- **No secrets or real PII:** Keep secrets in `.env` only, placeholders in `.env.example`, and never hardcode real credentials, tokens, or personal domains/paths in tracked files.

## 5. Verification Before Completing Any Task

Run these checks from the project root after finishing code edits:

1. Verify zero unused imports/variables and clean types:
   `npm run typecheck`
   `npx eslint . --max-warnings 0`
2. Run engine unit tests whenever `src/lib/` or `src/types/` changes:
   `npm test`
3. Inspect modified files for any duplicated helper logic, empty stubs, or obvious AI comments before reporting done.
