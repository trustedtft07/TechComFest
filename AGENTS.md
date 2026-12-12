# Saksidana Workspace Engineering Rules

Before writing or editing code in this repository, read and follow `.agents/skills/reusable-clean-code/SKILL.md`.

Non-negotiable rules for all contributors:
- Search `src/lib/`, `src/types/`, and `src/components/ui/` before creating any new helper, formatter, type, or UI component. Extract shared logic on 2+ uses rather than duplicating code across pages or API routes.
- Never leave empty functions, stub handlers, unused variables, unused imports, or redundant single-use intermediate variables.
- Use early-return guard clauses, concise domain naming, and direct functions without speculative wrapper layers.
- Never add obvious "what" comments, ASCII divider banners, emojis, hardcoded secrets, or personal domains/paths in tracked files.
- Verify changes with `npm run typecheck`, `npx eslint . --max-warnings 0`, and `npm test` before finishing.
