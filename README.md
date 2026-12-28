# ДГ № 52 „Илинденче“ (`ilindenche.net`)

Official website rebuild for Municipal Kindergarten No. 52 **"Ilindenche"** (*Детска градина № 52 „Илинденче“*) in Sofia, Bulgaria (`lang="bg"`).

Built to be fast, mobile-first, WCAG 2.1 AA accessible, zero-cookie (no tracking or consent banners), and easy for non-technical kindergarten staff to update directly through TinaCMS.

## Stack

- **Framework:** Next.js 15 (App Router) · React 19 · TypeScript
- **Styling & UI:** Tailwind CSS v4 · shadcn/ui · `@phosphor-icons/react` · Cyrillic `Ubuntu` via `next/font/google`
- **CMS:** TinaCMS + TinaCloud Free (Git-backed Markdown/JSON in `content/`)
- **Media Storage:** Cloudflare R2 (`media.ilindenche.net`, staging via `*.r2.dev`) through a hybrid Pages Router API route (`src/pages/api/s3/[...media].ts`) with client-side ≤1600px EXIF-stripping uploads (`IlindencheR2MediaStore`)
- **Hosting & DNS:** Vercel (Pro for launch) · Cloudflare Free DNS
- **Testing:** Vitest · Playwright with axe

See [`docs/adr/0001-vercel-pro-tina-r2-stack.md`](./docs/adr/0001-vercel-pro-tina-r2-stack.md) and [`docs/BLUEPRINT.md`](./docs/BLUEPRINT.md) for the full architectural rationale.

## Key Features

- **„Двор“ visual system & 6-item parent-first navigation:** `За нас`, `За родителите`, `Седмично меню`, `Документи`, `Събития`, `Контакти`, plus a 4-column municipal compliance footer.
- **Hybrid `Седмично меню` (`/sedmichno-menyu`):**
  - Always the menu of the current Mon–Sun week in Europe/Sofia (`src/lib/menu-week.ts`); a menu saved early waits for its Monday, 00:00.
  - Mobile-first „Днес“ day cards and desktop full-week table with `Детска градина` / `Ясла` switcher and automatic „Различно в Ясла“ callouts.
  - Interactive allergen highlighter: the 14 EU allergens (Regulation 1169/2011) plus `мед`.
  - Client-side „Поставете от Word“ clipboard table parser in TinaCMS + 30-second kitchen PDF fallback + 1-page `@media print` noticeboard sheet with official signature lines.
- **„Табло“ Document Library (`/dokumenti`):** Searchable, filterable rows across all 8 municipal categories (*Административни*, *Бланки*, *Бюджет и отчети*, *Обществен съвет*, *ДОД*, *Документи при постъпване*, *Профил на купувача*, *Достъп до информация / ЗДОИ*) with an archive toggle.
- **Bulgarian Municipal & WCAG 2.1 AA Compliance:** Semantic HTML, zero tracking cookies, click-to-load maps on `/kontakti`, *Декларация за достъпност* citing **МИДТ** (`midt.gov.bg`), *ЗДОИ*, and *Профил на купувача* (ЦАИС ЕОП).
- **SEO & 4-Tier 301 Redirects:** Preserves all legacy `ilindenche.net` page URLs, `/download-*` endpoints, Cyrillic `/uploads/*.pdf` files, wildcard fallbacks, `robots.txt`, and dynamic `sitemap.xml`.

## Local Development

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

To run locally with the TinaCMS visual editor (`/admin`):

```bash
pnpm tina:dev
```

## Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Run Next.js dev server |
| `pnpm tina:dev` | Run TinaCMS local GraphQL server + Next.js dev server (`/admin`) |
| `pnpm build` | Build Next.js production bundle |
| `pnpm tina:build` | Build TinaCMS admin bundle (`public/admin/`) and schema lockfile |
| `pnpm start` | Start production Next.js server |
| `pnpm typecheck` | Run TypeScript (`tsc --noEmit`) |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run the Vitest code tests (also run by CI on pull requests) |
| `pnpm test:content` | Check the published content itself (also run after each push to `main` as an alert); a normal CMS edit may fail it, so it never blocks publishing |
| `pnpm test:browser` | Open the main pages of the last `pnpm build` at phone and desktop widths and check errors, accessibility (axe) and sideways scrolling. Photos are replaced, so R2 is not asked. First time: `pnpm exec playwright install chromium` |
| `pnpm migrate:content` | The one-time import from `ilindenche.net`. It no longer runs to the end: it expects the content of the old site as it was, and stops after overwriting `content/settings/site.json` |
| `pnpm r2:upload` | Upload staged media in `scripts/media-manifest.json` to Cloudflare R2 (`--dry-run` / `--patch-content`) |
| `pnpm media:backup` | Copy new and changed files from R2 to a folder outside the repo ([guide](./docs/MEDIA-BACKUP.md)) |
| `pnpm media:restore` | List files missing from R2 and put back the ones you ask for; a dry run unless `--apply` is given |

## Environment Variables

Copy `.env.example` to `.env.local` and populate when enabling TinaCloud and Cloudflare R2:

- `NEXT_PUBLIC_TINA_CLIENT_ID`, `TINA_TOKEN` — TinaCloud project credentials.
- `TINA_SEARCH_TOKEN` — TinaCloud search index token; without it the CMS lists have no search box, and a wrong value fails `pnpm tina:build`.
- `S3_BUCKET`, `S3_REGION` (`auto`), `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` — Cloudflare R2 bucket credentials.
- `NEXT_PUBLIC_S3_CDN_URL` — Public R2 URL: use `https://pub-<id>.r2.dev` during zero-DNS staging, then switch to `https://media.ilindenche.net` on launch day.

## Deploy and Rollback

- **Deploy:** a merge to `main` deploys to production through Vercel, and every pull request gets a preview. A save in the CMS is a commit on `main`, so it deploys the same way in 2–3 minutes.
- **Build:** `vercel.json` runs `pnpm tina:build` and then `pnpm build`. Without `NEXT_PUBLIC_TINA_CLIENT_ID` and `TINA_TOKEN` it skips the first one, and `/admin` answers 404.
- **Variables:** `NEXT_PUBLIC_*` values are compiled in, so redeploy after changing one.
- **CMS schema:** commit `tina/tina-lock.json` with every change of the schema; `pnpm tina:dev` writes it again.
- **Uploads:** the R2 bucket's CORS policy must allow `GET`, `PUT` and `HEAD` with the `Content-Type` header from the address of the site.
- **Rollback:** revert the merge commit through a new pull request, or promote the previous deployment in Vercel (Instant Rollback). Neither touches the files in R2; those come back only from a [backup](./docs/MEDIA-BACKUP.md).

## Project Structure

```text
├── content/                 # Git-managed TinaCMS content (JSON & MDX)
│   ├── settings/            # SiteSettings singleton (announcement banner, buildings, contacts)
│   ├── menus/               # WeeklyMenu entries (YYYY-MM-DD.json)
│   ├── documents/           # Official documents across 8 municipal categories
│   ├── events/              # EventPost (Събития) MDX files
│   ├── projects/            # Active & archived Project MDX files
│   ├── groups/              # ClassroomGroup (Групи) JSON files
│   ├── albums/              # GalleryAlbum JSON files
│   └── pages/               # Evergreen institutional & statutory StaticPage MDX files
├── docs/
│   ├── BLUEPRINT.md         # Consolidated build specification & rubric
│   ├── CMS-GUIDE-BG.md      # Guide for the editors, in Bulgarian
│   ├── MEDIA-BACKUP.md      # Backup and restore of the photo storage
│   └── adr/                 # Architecture Decision Records
├── scripts/                 # Live-site migration & idempotent R2 upload scripts
├── src/
│   ├── app/                 # Next.js App Router pages, sitemap, robots, icon
│   ├── components/          # Layout, menu, documents, editorial, page & shadcn/ui components
│   ├── lib/                 # Content loaders, Zod schemas, redirects, BG slugifier, menu parser
│   └── pages/api/s3/        # Hybrid Pages Router media handler for next-tinacms-s3
├── tests/                   # Vitest code tests; `tests/content/` checks the migrated content
├── tina/                    # TinaCMS config, Word paste field & EXIF-stripping R2 media store
└── GLOSSARY.md              # Canonical Bulgarian & code domain vocabulary (formal „Вие“)
```

## Documentation

- [`GLOSSARY.md`](./GLOSSARY.md) — Canonical domain terms and formal „Вие“ Bulgarian copy voice
- [`docs/BLUEPRINT.md`](./docs/BLUEPRINT.md) — Full architectural & UX specification
- [`docs/adr/0001-vercel-pro-tina-r2-stack.md`](./docs/adr/0001-vercel-pro-tina-r2-stack.md) — Stack & hosting decision record
- [`docs/CMS-GUIDE-BG.md`](./docs/CMS-GUIDE-BG.md) — How to edit the site, for the kindergarten staff
- [`docs/MEDIA-BACKUP.md`](./docs/MEDIA-BACKUP.md) — How to back up and restore the photos and documents in R2
