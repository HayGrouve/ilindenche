# Improvement plan (audit of 2026-12-26)

Audited `main` at `1d7a4a6` with a local production build (`pnpm build && pnpm start`).

## Baseline

| Check | Result |
|---|---|
| Typecheck, lint, build | pass, 0 errors |
| Tests | 552 code tests and 30 content tests pass |
| First Load JS | Home 171 kB, Седмично меню 171 kB, Документи 160 kB, Контакти 130 kB |
| Lighthouse mobile, performance | Home 97, Седмично меню 96, Документи 97, Контакти 100 |
| Lighthouse mobile, accessibility | Home 93, Седмично меню 99, Документи 100, Контакти 93 |
| Lighthouse best practices, SEO | 100 on all four |
| axe, 60 URLs at 390, 768 and 1440 px | `definition-list` and `dlitem` (serious) on `/`, `/kontakti`, `/ekip`; `heading-order` on 5 pages; `image-redundant-alt` on 1 |
| Horizontal overflow, broken internal links, cookies | none |
| `pnpm audit` | 1 high (zod 3, through `tinacms`), 2 moderate (dev only), 1 low |

Photos on `media.ilindenche.net` could not load in the audit environment, so image weight is not measured. Finding 19 was measured in production afterwards.

## Findings

Impact and effort run from 1 to 5.

| # | Finding | Evidence | Impact | Effort | Risk | Decision |
|---|---|---|---|---|---|---|
| 1 | A client-side error blanks the whole site and shows an English message. There is no error page. | No `error.tsx` or `global-error.tsx` in `src/app`. Forcing a render error on `/sedmichno-menyu` left only "Application error: a client-side exception has occurred…" | 4 | 1 | low | **SHIP S1** |
| 2 | The zod validation library is sent to every visitor of the three busiest pages. | Chunk `5597`, 26.7 kB gzipped, is loaded by `/`, `/sedmichno-menyu` and `/dokumenti`. Client files import constants from `src/lib/types.ts`, which also holds the schemas. | 3 | 2 | low | **SHIP S2** |
| 3 | Screen readers get broken definition lists, skipped heading levels and repeated image names. | axe, above. Sources: `src/app/page.tsx:174`, `src/app/kontakti/page.tsx`, `src/app/ekip/page.tsx:96`, `EditorialProse.tsx`, `TodayCards.tsx:203`, `PhotoGallery.tsx` | 3 | 2 | low | **SHIP S3** |
| 4 | Working hours changed in the CMS do not reach the home page strip, the Контакти intro or the footer. | Hardcoded in `src/app/page.tsx:182`, `src/app/kontakti/page.tsx:66`, `Footer.tsx:38`; other pages read `settings.workingHours` | 3 | 1 | low | **SHIP S4** |
| 5 | The header dropdown stays open and covers the page after keyboard focus leaves it. „Копирайте имейла“ does nothing when the browser refuses clipboard access. | Tabbing past the last item leaves the panel open (`Header.tsx`). With `writeText` rejected, the button and status text do not change (`CopyEmailButton.tsx:21`). | 2 | 1 | low | **SHIP S5** |
| 6 | Document search finds nothing for Latin letters. | `/dokumenti?q=otchet` gives 0 results, „отчет“ finds the reports | 2 | 2 | low | **SHIP S6** |
| 7 | Small hardening and docs: `X-Powered-By` is sent, no `Permissions-Policy`, and the docs name different R2 variables than `.env.example`. | Response headers of `/`; `README.md:67` | 1 | 1 | low | **SHIP S7** |
| 8 | No closure dates are published, so the home page line and the calendar table stay hidden. | `closures: []` in `content/settings/site.json`; #46 | 4 | 1 | low | DEFER: needs dates from staff |
| 9 | The public domain still serves the old site. | #12 | 5 | 3 | high | DEFER: owner and staff decision |
| 10 | The data protection officer is a placeholder. | `dpo.name` in `content/settings/site.json`; #12 | 4 | 1 | low | PARTLY DONE (R2): the pages read as a finished text; the name is still needed from staff |
| 11 | The Content-Security-Policy only limits framing. | `next.config.ts` | 2 | 3 | med | DEFER: must be tested with a signed-in `/admin` |
| 12 | High zod advisory inside `tinacms`. | GHSA-mrhx-c7xc-m3w5, path `tinacms>zod`; the site's own zod 4.6.7 is patched | 2 | 3 | med | DEFER: forcing zod 4 on TinaCMS could break the editor |
| 13 | Next.js 15 is one major version behind. | 15.5.29 installed, 16.5.3 current | 2 | 4 | med | DEFER: framework upgrade |
| 14 | No browser or accessibility check runs in CI, which is how finding 3 got through. | `.github/workflows/ci.yml` | 3 | 3 | low | **DONE (R6)** |
| 15 | Browser errors are not reported to anyone. | No reporting code in `src/` | 2 | 2 | low | DEFER: new service, privacy decision |
| 16 | No calendar file for closures and events. | No `.ics` route; nurseries abroad publish year-ahead closure lists | 2 | 2 | low | DEFER: product decision, needs finding 8 first |
| 17 | FAQ, administrative services and consultation hours pages. | #53 | 3 | 2 | low | DEFER: needs text from staff |
| 18 | `dev2.log`, a local dev server log, is committed. | `git ls-files dev2.log` | 1 | 1 | low | **DONE (R8)** |
| 19 | Most photos do not load in production, because the image quota at Vercel is used up. The page shows a broken image, although the original file is available. | `/_next/image` answers 402 `OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED` for every copy that is not cached: 267 of 359 on 7 pages, among them all 5 photos of `/sabitiya/2025-03-22-den-na-vodata` and all 8 of `/za-roditelite/eplr`. `next.config.ts` allows 16 widths per photo; 2048 and 3840 give the same bytes as smaller ones, because originals are at most 1600 px. | 5 | 2 | low | **SHIP S8** |

## SHIP items and acceptance criteria

All items: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:content` and `pnpm build` pass, and tests use made-up data. Copy is formal Bulgarian („Вие“).

**S1. Bulgarian error page** (version 2)
- Any crash of a page or of the root layout, in the browser or on the server, shows one Bulgarian page (it needs JavaScript; without it a server crash stays blank), `src/app/global-error.tsx`, with its own `<html lang="bg">` and `<title>`. It names the kindergarten and has a retry button that reloads the page, a link home and a link to Контакти.
- The heading gets focus. The page shows no technical details; the error is still logged to the console.
- There is no `error.tsx`, and a test fails if one is added.
- No hydration errors under random script delays.

Version 1 (#74) also had `src/app/error.tsx`, which kept the header and footer. It was rolled back from production (#78): when scripts arrived in an unlucky order, hydration failed at random (React #418) and React rendered the page again in the browser. Measured with random script delays: 10 of 591 loads with version 1, 0 of 967 on builds without it, 0 of 362 with only `global-error.tsx`, and 0 of 707 with version 2. The price of version 2 is that the header and footer disappear on a crash.

**S2. No zod in the browser**
- No client chunk loaded by a public page contains zod.
- First Load JS falls by at least 20 kB on Home, Седмично меню and Документи.
- Existing imports from `@/lib/types` in the CMS, scripts and tests keep working.
- A test fails if a client module can reach zod again through value imports.

**S3. Valid lists, headings and image names**
- axe reports no `definition-list`, `dlitem`, `heading-order` or `image-redundant-alt` on any sitemap URL at the three widths.
- No visible change to the layout.

**S4. Working hours from the CMS**
- Home, Контакти and the footer show `settings.workingHours`. No hours are hardcoded in `src/app` or `src/components`.
- Text in an unexpected format is shown as written, never dropped.

**S5. Dropdown and copy button**
- The dropdown closes when focus moves outside it. Escape, outside click and moving between items work as before.
- When copying fails, the visitor sees and hears a Bulgarian message, and the address is easy to copy by hand.

**S6. Latin search in Документи**
- `otchet`, `byudzhet` and `pravilnik` find what „отчет“, „бюджет“ and „правилник“ find.
- Results for Cyrillic queries do not change.

**S7. Headers and docs**
- `X-Powered-By` is gone, and `Permissions-Policy` turns off camera, microphone and geolocation.
- README uses the variable names in `.env.example`.

**S8. Photos without the image optimizer** (version 2)
- The site loads every photo from its original file: `images.unoptimized` in `next.config.ts`. No page requests `/_next/image`, so the quota no longer matters.
- A photo whose original is missing shows its alt text, also when it failed before hydration, and is not requested in a loop.
- Preloading, lazy loading, layout and the photo viewer do not change.
- The photo removal steps in `docs/CMS-GUIDE-BG.md` still clear the resized copies that Vercel cached before this change.

Version 1 (#77) kept the optimizer and switched to the original after the resized copy failed. That cost a failed request for every photo, and the quota (5,000 a month) is shared with the other sites in the account. The price of version 2 is larger files: phones get the same photo as computers.

The audit itself probably used the last of the quota: its production crawl requested many widths, 4 cached copies date from that crawl, and every uncached request afterwards failed. Later checks must not crawl `/_next/image` in production.

## Order

S8 goes first, because photos are broken in production now. Then, by impact against effort: S1, S4, S3, S2, S5, S6, S7. S4 follows S3 and S6 follows S2, because they touch the same files. The rest run in parallel. Each item goes to `main` through its own PR, one at a time.

## Deploy and rollback

A merge to `main` deploys to production through Vercel; each PR gets a preview and the `CI` checks first. To roll back, revert the PR's merge commit through a new PR, or promote the previous deployment in Vercel (Instant Rollback). No item changes content, data or environment variables.

## Outcome (2026-12-26)

Every item was graded by a reviewer who had not written it; 8 of 10 was the bar.

| Item | Grade | PR |
|---|---|---|
| S3 | 8.8 | #73 |
| S1, version 1 | 8.7 | #74, rolled back in #78 |
| S4 | 9.6 | #75 |
| S2 | 9.5 | #76 |
| S8 | 9.3 | #77 |
| S5 | 9.25 | #79 |
| S6 | 9.1 | #80 |
| S7 | 9.5 | #81 |
| S1, version 2 | 9.6 | the PR that adds this table |

The review of S1 version 1 did not load pages with scripts arriving in random order, so it missed the hydration error. Check that for any change to the root layout or to Next.js's special files.

## Second round (2026-12-28)

| Item | What changed |
|---|---|
| R1 | Removed a gallery entry whose file is gone. The migration script skips it too, although that script no longer runs to the end. The content check no longer expects an exact number of photos. |
| R2 | Контакти and Политика за лични данни name the role and the published contact details, with no note to the editors. The old note was still in the migration script and is gone; `tests/content/` fails if one is published again. The name of the officer is still missing. |
| R4 | Launch and staff documents and notes about accounts left the repo. README keeps what a developer needs: variables, deploy and rollback. |
| R5 | `pnpm media:backup` and `pnpm media:restore` ([guide](docs/MEDIA-BACKUP.md)). The server also limits uploads: photos to 5 MB and documents to 20 MB. The largest stored files are 1.1 MB and 15.3 MB. |
| R6 | A `browser` job in CI opens 20 pages of the production build at 390 and 1440 px, plus the open menu and the open photo viewer. It checks console and page errors, axe and sideways scrolling, with no secrets and no request to the photo storage. |
| R7 | The content check accepts any working hours in the format that search engines can read. |
| R8 | `dev2.log` is no longer tracked, and logs are ignored. |
