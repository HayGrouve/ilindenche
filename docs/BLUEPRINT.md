# ДГ № 52 „Илинденче“ (`ilindenche.net`) — Build-Ready Blueprint

> **Planning Map:** [HayGrouve/ilindenche#1](https://github.com/HayGrouve/ilindenche/issues/1)  
> **Domain Vocabulary:** [`GLOSSARY.md`](../GLOSSARY.md) *(warm, polite formal **„Вие“**)*  
> **Architecture Decision:** [`docs/adr/0001-vercel-pro-tina-r2-stack.md`](./adr/0001-vercel-pro-tina-r2-stack.md)  
> **Primary Research Branches (throwaway, never merged):**  
> - Site Audit & URL Inventory: [`research/site-audit`](https://github.com/HayGrouve/ilindenche/blob/research/site-audit/docs/research/site-audit.md) (#2)  
> - Stack & Free-Tier Verification: [`research/stack-verification`](https://github.com/HayGrouve/ilindenche/blob/research/stack-verification/docs/research/stack-verification.md) (#3)  
> - Bulgarian & Sofia Municipal Requirements: [`research/municipal-requirements`](https://github.com/HayGrouve/ilindenche/blob/research/municipal-requirements/docs/research/municipal-requirements.md) (#4)  
> **Validated Prototypes (throwaway, never merged):**  
> - Weekly Menu UX: [`prototype/weekly-menu`](https://github.com/HayGrouve/ilindenche/blob/prototype/weekly-menu/docs/prototypes/weekly-menu-opus.html) (#8)  
> - Visual Direction („Двор“ + „Табло“): [`prototype/visual-direction`](https://github.com/HayGrouve/ilindenche/blob/prototype/visual-direction/docs/prototypes/visual-direction-opus.html) (#9)

---

## 1. Locked Technical Stack (ADR-0001)

| Layer | Decision |
|---|---|
| **Hosting** | **Vercel Pro** (upgraded before launch; Vercel Hobby rejected due to personal/non-commercial ToS & AI training default) |
| **Framework** | **Next.js (App Router)** + Tailwind v4 + shadcn/ui + `@phosphor-icons/react` + Cyrillic `next/font` |
| **CMS** | **TinaCMS + TinaCloud Free** (2 seats, Git-backed Markdown/JSON). **Mandatory onboarding order:** Headmistress / official kindergarten email registers as **Owner (Seat 1)** first → invites Developer as **Admin (Seat 2)** during build → post-launch Developer exits Seat 2 (retaining Git/CI access) and second teacher takes Seat 2. Every editor must also be a **collaborator on the project**; organization membership alone cannot edit. Saves are committed by TinaCloud's bot with the editor as co-author (no GitHub accounts for staff). Set up 2026-12-21. |
| **Media API** | Single hybrid Pages Router route `pages/api/s3/[...media].ts` using `next-tinacms-s3` (`createMediaHandler`) + `@tinacms/auth` (`isAuthorized`). Uses direct browser → R2 presigned PUTs (bypasses 4.5 MB limit, sends no ACL header, supports PDFs natively). |
| **Media Storage** | Developer's **Cloudflare R2** bucket behind `media.ilindenche.net` (CORS allows `PUT` and `Content-Type` from site origin). |
| **Media Store Client** | Custom `IlindencheR2MediaStore` subclassing `TinaCloudS3MediaStore`: client-side Canvas resize of raster images to **≤1600px** WebP/JPEG (strips EXIF/GPS metadata from children's photos), untouched PDF pass-through, collision-safe filenames, and no 2-second artificial delay. |
| **Domain** | `ilindenche.net` registration moves from SuperHosting (Tucows) to the developer's **Vercel** team; the registered owner stays ДГ № 52 „Илинденче“. Steps and the request to SuperHosting: [`LAUNCH-RUNBOOK.md`](./LAUNCH-RUNBOOK.md) Phase 2. |
| **DNS** | **Cloudflare Free DNS**, set as the nameservers at Vercel (required for the R2 custom domain, which needs a full Cloudflare zone in the bucket's account). Apex/`www` point to Vercel with **DNS-only (grey cloud)**. Existing MX/TXT records are kept as they are: the domain's mail goes to Google Workspace (`smtp.google.com`), and nobody is known to use it, so it stays until that is confirmed. Staff use `@edu.mon.bg` addresses. |
| **Privacy / Cookies** | **Zero tracking/analytics cookies and zero unconsented third-party iframes** (click-to-load maps / direct Google Maps links) → **no cookie consent banner required** (`ЗЕТ чл. 4а, ал. 4`). |

---

## 2. Information Architecture & Navigation (#7)

- **Top Header (single line, Logo → `/` + 6 items):**
  1. **За нас** *(dropdown)*: Кои сме ние, История, Мисия и визия, Екип и групи (`/ekip`), Проекти (`/proekti`)
  2. **За родителите** *(dropdown)*: Прием (`kg.sofia.bg` guide), Документи при постъпване, Дневен режим, Родителски срещи, Празничен календар
  3. **Седмично меню** (`/sedmichno-menyu` — direct 1-tap link)
  4. **Документи** (`/dokumenti` — unified searchable/filterable library)
  5. **Събития** (`/sabitiya` — `Галерия` `/galeriya` surfaced cleanly from `Събития`, Homepage, and Footer)
  6. **Контакти** (`/kontakti` — Сграда 1 & Сграда 2, click-to-call `tel:`, official email, visiting hours, privacy-safe maps; no web contact form)
- **Footer (4 columns, dark forest `#0F3027`):**
  1. *За градината*: Кои сме ние, Екип и групи, Проекти, Галерия
  2. *За родителите*: Седмично меню, Прием (`kg.sofia.bg`), Документи при постъпване, Дневен режим
  3. *Прозрачност*: Бюджет и отчети, Обществен съвет, Профил на купувача (ЦАИС ЕОП link), Достъп до информация (ЗДОИ)
  4. *Правна информация*: **Декларация за достъпност** (citing **МИДТ** `midt.gov.bg`, June 2026 update), Политика за лични данни, Общи условия, Карта на сайта

---

## 3. Visual System („Двор“ + „Табло“, #9)

- **Theme:** Light mode only in v1; all brand colors isolated in CSS custom properties (`--brand`, `--brand-deep`, `--brand-soft`, `--brand-accent`) for a 1-minute retune when the new logo arrives.
- **Palette (WCAG 2.1 AA/AAA ≥6.39:1):**
  - Page surface: soft mint `#F2F7F3`, card surface `#FFFFFF`, body ink `#132E20`, muted `#44684F`
  - Primary accent: linden green `#1A6340` (`7.23:1` white text), dark forest footer `#0F3027`
  - Warm highlight: marigold `#F3B53F` (with `#132E20` ink, `7.98:1`) exclusively for `Извънредно съобщение` (`AnnouncementBanner`) and the homepage `Седмично меню` highlight card
- **Shape & Logo:** 20px cards, pill primary CTAs, single swappable `logoMark` component.
- **Key Layouts:**
  - **Homepage:** Marigold dismissible `AnnouncementBanner` → single-line header → large cropped yard photo hero with overlapping welcome card → 4-card parent quick-action strip → asymmetric latest `Събития` + compact **„Днес в чинията“** card → side-by-side **Сграда 1** and **Сграда 2** cards → 4-column compliance footer.
  - **`/dokumenti` („Табло“):** Category sidebar with live document counts + keyword search + „Архив“ toggle + scannable document rows with dates and download CTAs.
  - **`/sedmichno-menyu` (#8):** Mobile defaults to **„Днес“** day cards with Mon–Fri pills; desktop renders the full-week scannable table with today highlighted and automatic „различно в Ясла“ callouts; includes `Детска градина` / `Ясла` switcher, interactive allergen highlighter, clean 1-page `@media print` noticeboard sheet (with *Мед. сестра / Готвач / Домакин / Директор* signature lines), and automatic PDF-card fallback when only PDFs are uploaded.

---

## 4. TinaCMS Content Model & Editor Guardrails (#14)

- **Git layout (`content/`):**
  - `content/settings/site.json` — `SiteSettings` singleton (`AnnouncementBanner`, Сграда 1 & 2 contacts/hours, DPO)
  - `content/events/YYYY-MM-DD-latin-slug.mdx` — `EventPost` (`Събития`)
  - `content/menus/YYYY-MM-DD.json` — `WeeklyMenu` (`Седмично меню`, keyed by Monday date)
  - `content/documents/*.json` — `Document` (`Документи`, 8 categories, R2 PDF and/or `externalUrl`, `archived` boolean, optional `accessibilitySummary`)
  - `content/projects/*.mdx` — `Project` (`Проекти`, `active` | `archived`)
  - `content/groups/*.json` — `ClassroomGroup` (`Групи`, powering `/ekip` + `/ekip/[slug]`)
  - `content/albums/*.json` — `GalleryAlbum` (`Албуми`)
  - `content/pages/*.mdx` — `StaticPage` (`Страници`)
- **R2 `uploadDir`s (`media.ilindenche.net/`):** `events/`, `albums/`, `projects/`, `menus/`, `documents/`.
- **Non-technical guardrails (`tina/config.ts`):**
  1. Delete locks: `allowedActions: { create: false, delete: false }` on `SiteSettings`; `delete: false` + readonly filenames on `StaticPage`.
  2. Automatic Bulgarian → Latin transliteration slugifier (`ui.filename.slugify`) on dynamic collections.
  3. 100% Bulgarian admin labels & plain-language helper copy.
  4. Inline GDPR photo consent reminder + automatic Bulgarian `alt` fallback for WCAG 1.1.1.
  5. Custom client-side **„Поставете от Word“** clipboard table parser field on `WeeklyMenu` (live 5×6 validation) + collapsed „Разлика за Ясла“ override + optional `pdfKindergarten`/`pdfNursery` fallback fields.

---

## 5. Content Migration & 4-Tier 301 Redirect Policy (#6)

- **Full Historical Migration with cleanup (~1.5–2 dev days, 51.84 MB total):**
  - Migrate all 13 `Събития`, 3 `Проекти` (consolidate `/proekti/` + `/proekti/proekt.html` into `Силен старт`; drop 3 broken Google Drive `<img>` tags), 36 working downloadable documents, all 9 historical menu PDFs archived on R2 (only current week displayed prominently), and evergreen pages.
  - Re-host the 2 working Google Drive admissions PDFs onto R2.
  - Drop empty `proekt-sofiya-sportuva.html` album (`301` → `/proekti/sofiya-sportuva`); deduplicate 5 shared album/event photos.
  - Populate statutory pages (*Профил на купувача*, *Обществен съвет*, *Декларация за достъпност*, *ЗДОИ*); 301-consolidate overlapping empty stubs (`Седмична програма` → `Дневен режим`, `Почивни дни и ваканции` → `Празничен календар`, `Допълнителни дейности` → `/dokumenti/dopalnitelni-obrazovatelni-deynosti`).
- **4-Tier 301 Redirects (`next.config.ts` / `vercel.json`):**
  1. Exact 301s for all 69 crawled page URLs (incl. broken live links `/za-roditelite/sedmicno menu.html` literal & `%20`, `praznicen-calendar.html`, `pochivni-dni-i-vakancii.html`, `materialna-baza.html`, duplicate `/za-nas/ekip.html`, and `/kontakti/?cf=1|2`).
  2. Exact 301s for all 34 working `/download-{id}/`, both Cyrillic `/uploads/*.pdf` paths, and broken `/download-151/` (mapped to working „Споразумение…“ PDF on `media.ilindenche.net`).
  3. Wildcard catch-alls: `/sabitiya/:slug*.html` → `/sabitiya`, `/gallery/:slug*.html` → `/galeriya`, unknown `/download-:id/` → `/dokumenti`.
  4. Canonical `https://ilindenche.net` enforcement (`http://` & `www` → 301 apex) + 4 weeks of Google Search Console 404 monitoring.
- **Metadata & Crawling:** `<title>` pattern `<Страница> – ДГ № 52 „Илинденче“ – София`, canonical tags, valid `sitemap.xml` (including all `Събития`, `Проекти`, `Групи`, and `Страници`) and `robots.txt`.

---

## 6. `/lead` Implementation Slices, Hard Gates & 8/10 Rubric (#16)

### Ordered Waves & Disjoint File Ownership

| Wave | Slice | Owned Files / Boundaries |
|---|---|---|
| **Wave 1** | **1A · App Shell & Design System** | `package.json`, `next.config.ts` (4-tier 301s + `images`), `src/app/layout.tsx`, `src/app/globals.css`, `src/components/layout/{Header,Footer,AnnouncementBanner,MobileNav,LogoMark}.tsx`, `src/components/ui/*`, `src/app/{robots,sitemap}.ts` |
| **Wave 1** | **1B · TinaCMS & R2 Pipeline** | `tina/config.ts`, `tina/fields/WordMenuPasteField.tsx`, `tina/media/ilindenche-r2-media-store.ts`, `pages/api/s3/[...media].ts`, `src/lib/{slugify-bg,content}.ts`, seed `content/` |
| **Wave 2** *(parallel)* | **2A · Home, Institutional, Groups, Contacts & Legal** | `src/app/page.tsx`, `src/app/za-nas/**`, `src/app/ekip/**`, `src/app/za-roditelite/**`, `src/app/kontakti/**`, `src/app/(legal)/**` |
| **Wave 2** *(parallel)* | **2B · `Седмично меню`** | `src/app/sedmichno-menyu/**`, `src/components/menu/**`, `src/lib/menu-parser.ts`, menu unit tests |
| **Wave 2** *(parallel)* | **2C · `/dokumenti` („Табло“), `Събития`, `Проекти`, `Галерия`** | `src/app/dokumenti/**`, `src/components/documents/**`, `src/app/sabitiya/**`, `src/app/proekti/**`, `src/app/galeriya/**` |
| **Wave 3** | **3A · Migration & Redirect Verification** | `scripts/migrate-ilindenche.ts`, migrated `content/**` + R2 assets, `tests/redirects.test.ts` |

### Hard Gates (Binary Pass/Fail)

1. `pnpm typecheck` (`tsc --noEmit`) — 0 errors
2. `pnpm lint` — 0 errors
3. `pnpm test` — unit tests pass (Bulgarian slugifier, Word menu parser + Ясла diff, 4-tier 301 redirect map)
4. `pnpm build` (Next.js + TinaCMS build) — exits 0
5. `browser-qa` smoke check — 0 console/page errors, 0 failed network requests, 0 tracking cookies

### Graded Areas (Bar: 8/10 Each, Fresh Graders)

1. **Visual & Responsive UX** — `browser-qa` at 390px / 768px / 1440px, „Двор“ + „Табло“ fidelity, swappable `logoMark`, `@media print` noticeboard menu
2. **Accessibility & Municipal Compliance** — `axe-core` WCAG 2.1 AA (0 critical/serious), `lang="bg"`, formal „Вие“ + `GLOSSARY.md`, МИДТ *Декларация за достъпност*, *ЗДОИ*, *Профил на купувача*, zero cookies
3. **SEO & Redirect Integrity** — 100% 301 coverage across all 69 URLs + 34 `/download-*` + `/uploads/*` + wildcards, canonical HTTPS apex, metadata, `sitemap.xml`, `robots.txt`
4. **CMS & Editor Ergonomics** — 100% Bulgarian `/admin`, delete locks, Word paste parser + PDF fallback, ≤1600px EXIF-stripping `IlindencheR2MediaStore`
5. **Code Quality & Spec Adherence** — `code-review` Standards + Spec axes, ADR-0001 compliance
