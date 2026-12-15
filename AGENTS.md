# Saksidana Workspace Engineering Rules

Before writing or editing code in this repository, read and follow `.agents/skills/reusable-clean-code/SKILL.md`.

Non-negotiable rules for all contributors:
- Search `src/lib/`, `src/types/`, and `src/components/ui/` before creating any new helper, formatter, type, or UI component. Extract shared logic on 2+ uses rather than duplicating code across pages or API routes.
- Never leave empty functions, stub handlers, unused variables, unused imports, or redundant single-use intermediate variables.
- Use early-return guard clauses, concise domain naming, and direct functions without speculative wrapper layers.
- Never add obvious "what" comments, ASCII divider banners, emojis, hardcoded secrets, or personal domains/paths in tracked files.
- Verify changes with `npm run typecheck`, `npx eslint . --max-warnings 0`, and `npm test` before finishing.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
