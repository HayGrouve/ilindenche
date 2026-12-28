# Project Agent Instructions

Global stack, CLI, and git workflow rules come from `~/projects/agent-home/rules/global.md`. Keep this file focused strictly on what is unique to this repo.

## Key Files
- **`GLOSSARY.md`** — Domain terms used in code, UI copy, and PRs. Read before exploring or naming concepts.
- **`docs/adr/`** *(if present)* — Architecture decision records.

## Commands
- Dev: `pnpm dev`
- Typecheck / lint: `pnpm typecheck` / `pnpm lint`
- Test: `pnpm test` (code), `pnpm test:content` (published content; also run after each push to `main` by `.github/workflows/content-check.yml`)
- Browser checks: `pnpm build && pnpm test:browser` (Playwright and axe at 390 and 1440 px, in `e2e/`)

## Project-Specific Conventions
- **Tests in `tests/` must pass whatever staff publish, change or delete.** Use made-up data (`tests/fixtures/`); checks of what is published go in `tests/content/`. CI (`ci.yml`) runs on pull requests only, because the CMS saves straight to `main`. `content-check.yml` runs `tests/content/` after pushes to `main` as an alert only; never make it a required check. The same goes for the `browser` job in `ci.yml`: `e2e/` opens the published pages, so it finds entries through the sitemap and names no event, group or photo.
- **This repo is public.** Launch steps, staff questions and anything about accounts, domain transfer or who holds which access stay out of it.
