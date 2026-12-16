# Project Agent Instructions

Global stack, CLI, and git workflow rules come from `~/projects/agent-home/rules/global.md`. Keep this file focused strictly on what is unique to this repo.

## Key Files
- **`GLOSSARY.md`** — Domain terms used in code, UI copy, and PRs. Read before exploring or naming concepts.
- **`docs/adr/`** *(if present)* — Architecture decision records.

## Commands
- Dev: `pnpm dev`
- Typecheck / lint: `pnpm typecheck` / `pnpm lint`
- Test: `pnpm test` (code), `pnpm test:content` (migrated content, by hand)

## Project-Specific Conventions
- **Tests in `tests/` must pass whatever staff publish, change or delete.** Use made-up data (`tests/fixtures/`); checks of what is published go in `tests/content/`. CI runs on pull requests only, because the CMS saves straight to `main`.
