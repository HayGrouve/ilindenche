# Stack & Free-Tier Verification: Next.js + TinaCMS + Cloudflare R2 + Hosting

> **Issue**: [HayGrouve/ilindenche#3](https://github.com/HayGrouve/ilindenche/issues/3)  
> **Research date**: December 9, 2026  
> **Method**: Direct inspection of primary official documentation, legal terms, Cloudflare/Vercel/Tina pricing configs, and package source code (`tinacms@3.15.2`, `next-tinacms-s3@24.0.5`, `@tinacms/auth@1.1.5`).

---

## Executive Summary & Verdicts

| # | Area | Verdict | Bottom Line |
|---|---|---|---|
| **1** | **TinaCloud Free 2-user limit & seat handoff** | **CAVEAT** (PASS with required onboarding order) | Free plan ($0 forever) allows **2 users max**, unlimited projects/collections/documents, and 100 GB/mo bandwidth. Post-launch Git pushes and builds do **not** require a TinaCloud seat. **Critical trap**: there is no self-service Owner transfer/self-removal, and Tina ToS §1.3.1 states the client should hold the account. **Fix**: Headmistress/kindergarten must register the TinaCloud account as **Owner** (seat 1) from day one, inviting Developer as **Org/Project Admin** (seat 2) during build, then swapping seat 2 to the second teacher post-launch. |
| **2** | **`next-tinacms-s3` + Next.js App Router + Cloudflare R2 (PDFs & ~1600px resize)** | **CAVEAT** (PASS with known adapters) | `next-tinacms-s3@24.0.5` is **Pages Router only** (`NextApiRequest`/`NextApiResponse`), uses **direct browser→R2 presigned PUTs** (so uploads **bypass** Vercel's 4.5 MB body limit!), sends **no ACL header** (safe on R2 despite stale Tina docs), sets `requestChecksumCalculation: 'WHEN_REQUIRED'` (prevents AWS SDK v3 R2 checksum failure), and **natively supports PDFs** (`type: 'image'` with `accept: 'pdf'` renders a file icon, not a broken `<img>`). **Three required adaptations**: (a) client-side image resize (≤1600px + EXIF/GPS strip) in a `TinaCloudS3MediaStore` subclass, (b) R2 bucket CORS policy for `PUT`, and (c) **full Cloudflare DNS delegation** for `ilindenche.net` (Partial CNAME setup is Business/Enterprise-only, so `media.ilindenche.net` cannot attach to R2 without Cloudflare nameservers). |
| **3** | **Vercel Hobby Terms of Service for a Sofia municipal kindergarten** | **BLOCKER** | Vercel ToS §4 restricts Hobby strictly to *"personal or non-commercial use"* with no-notice termination and no support. Any paid developer/agency work violates Hobby outright; even 100% pro bono, hosting an official municipal institution's primary website on a developer's personal Hobby account carries unacceptable suspension risk, 30-day hard pauses on quota overrun, and default AI Model Training opt-in (ToS §3). **Do not deploy `ilindenche.net` on Vercel Hobby.** |
| **4** | **Recommended $0/month Stack** | **PASS** | **Next.js (App Router, `output: 'export'`) + TinaCMS (`tinacms@3.15.2`, TinaCloud Free) + Cloudflare Pages (or Workers Static Assets) + 1 Cloudflare Pages Function (`/api/s3/[[media]].ts`) + Cloudflare R2 (`media.ilindenche.net`) + Cloudflare Free DNS**. Truly $0/mo, explicitly permits institutional/commercial use, zero SSR CPU-limit risk, unlimited static requests, up to 2,000 static 301 redirects, and full TinaCMS client-side visual editing. |

---

## 1. TinaCloud Free 2-User Limit & Seat Handoff

### 1.1 Exact Current TinaCloud Free Plan Limits

Verified directly from Tina's production pricing config ([`tinacms/tina.io/content/main/pricing.json`](https://github.com/tinacms/tina.io/blob/main/content/main/pricing.json) / [tina.io/pricing](https://tina.io/pricing)) and [Tina.io Pricing and Payment Terms](https://github.com/tinacms/tina.io/blob/main/content/main/pricing-and-payment-terms.json) (last modified Nov 11, 2026):

| Dimension | TinaCloud Free | Next Tier (Team — $29/project/mo or $290/yr) |
|---|---|---|
| **Price** | **$0 forever** (per-project billing unit) | $29/project/month |
| **Users / Seats** | **2 included, 2 hard maximum** (no add-on seats) | 3 included, up to 10 ($9/extra seat/mo) |
| **Roles** | **3 roles**: Owner, Admin, Editor | 3 roles: Owner, Admin, Editor |
| **Projects** | **Unlimited** | Per project |
| **Collections (Content Types)** | **Unlimited** | Unlimited |
| **Documents** | **Unlimited** | Unlimited |
| **Bandwidth / month** | **100 GB** | 500 GB |
| **Repo-based Media Asset Cap** | 100 MB per file (GitHub limit; N/A when using R2) | 100 MB |
| **Editorial Workflow (PR/Draft review)** | **Not included** (`false`) — edits commit directly to branch | Included |
| **GitHub Repositories** | Public and private repos supported via the Tina.io GitHub App (`https://tina.io/docs/tinacloud/dashboard/projects`); `HayGrouve/ilindenche` is public | Same |
| **Support** | Community (Discord + docs) | Team support |

> **Note on Editorial Workflow**: On the Free plan, when staff click **Save**, TinaCloud commits directly to `main` (triggering an automatic rebuild/deploy). There is no built-in PR-approval workflow on Free ([tina.io/docs/tinacloud/editorial-workflow](https://tina.io/docs/tinacloud/editorial-workflow)). For a 2-person kindergarten team (Headmistress + 1 teacher), direct publish is actually preferable (simpler UX), provided schema validation and clear Bulgarian field labels guard against broken content.

### 1.2 Seat Handoff Mechanics & Critical Owner Trap

Verified from [Organizations](https://tina.io/docs/tinacloud/dashboard/organizations), [Project Collaborators](https://tina.io/docs/tinacloud/dashboard/users), [Registration](https://tina.io/docs/tinacloud/dashboard/registration), [Projects](https://tina.io/docs/tinacloud/dashboard/projects), [TinaCloud FAQ](https://tina.io/docs/tinacloud/alpha-faq), and [Tina.io Terms of Service](https://tina.io/terms-of-service) (last modified Nov 11, 2026):

1. **Roles hierarchy**:
   - Organization roles: `Owner`, `Org Admin` (can create projects, list all org projects, manage collaborators), `Org Editor` (cannot manage collaborators). Org members must also be explicitly assigned to a project to edit content.
   - Project roles: `Project Admin` (edit content, manage project configuration & collaborators) and `Project Editor` (edit content & view overview only).
2. **Trap — Do NOT make the Developer the TinaCloud Account Owner**:
   - The TinaCloud Dashboard does **not** document a self-service "transfer organization ownership" or "owner self-removal" flow; ownership changes/deletions require emailing `support@tina.io`.
   - More importantly, **[Tina.io Terms of Service §1.3.1 (*Agencies and Collaborators*)](https://tina.io/terms-of-service)** explicitly states:
     > *"If you manage a project for a client, the client should hold the User Account, and you may be added to it as a collaborator. The account holder is responsible for the account and its content, and each collaborator is responsible for their own use of the Service under this Agreement."*
3. **Verified Working Handoff Workflow**:
   - **Step 1 (Setup)**: The Headmistress (or an official kindergarten email address) registers the TinaCloud account using email/password ([Registration docs](https://tina.io/docs/tinacloud/dashboard/registration) — **no GitHub account required for staff**). She holds **Seat 1 (Owner)**.
   - **Step 2 (Build & Testing)**: Headmistress invites the Developer as **Org Admin + Project Admin** (**Seat 2**). The Developer creates the TinaCloud project inside the organization and installs/authorizes the `Tina.io` GitHub App on `HayGrouve/ilindenche`.
   - **Step 3 (Post-Launch Handoff)**: Headmistress removes the Developer from the project & organization in the TinaCloud Dashboard (freeing Seat 2) and invites the second teacher as **Project Editor** (**Seat 2**).
4. **Does removing the Developer break GitHub App sync or future Git development?**
   - **GitHub App sync — NO**: TinaCloud connects to GitHub via the `Tina.io` GitHub App installation authorized on the repository, not a user's TinaCloud login. Per [TinaCloud FAQ Q1 & Q7](https://tina.io/docs/tinacloud/alpha-faq): *"It also allows authorization for different types of users... to login and edit their site without needing to grant direct access to the repository in GitHub"* and *"By default when using TinaCloud, the author on Git commits is the TinaCloud GitHub app."*
   - **Developer pushing code via Git — NO seat required**: Commits pushed directly to GitHub by the Developer are indexed automatically by TinaCloud via the GitHub App webhook (watching `tina/tina-lock.json`, per [Going to Production with TinaCloud](https://tina.io/docs/tinacloud/overview)). Running `tinacms build` locally or in CI uses only `NEXT_PUBLIC_TINA_CLIENT_ID` and the project's read-only `TINA_TOKEN` — no TinaCloud user login is involved.
   - **Residual operational caveat**: While out of the 2 seats, the Developer cannot open `app.tina.io` to rotate tokens, edit allowed `Site URL(s)`, or click *Refresh Webhooks* / *Branch Reindex* ([Projects docs](https://tina.io/docs/tinacloud/dashboard/projects)). Those rare maintenance tasks require either the Headmistress clicking them as Owner, or temporarily swapping Seat 2 during a maintenance window.

**Verdict (Q1): CAVEAT (PASS when Headmistress/kindergarten holds Owner Seat 1 from day one).**

---

## 2. `next-tinacms-s3` + Next.js App Router + Cloudflare R2

All claims below were verified directly against the published npm package source in `tinacms/tinacms` (`next-tinacms-s3@24.0.5`, `@tinacms/auth@1.1.5`, `tinacms@3.15.2`) and Cloudflare R2's official documentation (updated Dec 6–8, 2026).

### 2.1 App Router vs. Pages Router & `@tinacms/auth`

- **`next-tinacms-s3` (`createMediaHandler`) is Pages Router ONLY**:
  - Source: [`packages/next-tinacms-s3/src/handlers.ts` (lines 24, 33, 71–134)](https://github.com/tinacms/tinacms/blob/main/packages/next-tinacms-s3/src/handlers.ts).
  - `createMediaHandler` returns `(req: NextApiRequest, res: NextApiResponse)` and relies on Node/Pages Router APIs (`req.query.key`, `req.query.media`, `res.status(...).json(...)`). It cannot be exported directly from an App Router `app/api/.../route.ts` handler.
- **`@tinacms/auth` (`isAuthorized`) is also Pages Router, but `isUserAuthorized` is framework-agnostic**:
  - Source: [`packages/@tinacms/auth/src/index.ts` (lines 14–87)](https://github.com/tinacms/tinacms/blob/main/packages/%40tinacms/auth/src/index.ts).
  - `isAuthorized(req: NextApiRequest, expectedClientID?)` reads `req.headers.authorization` (Node `IncomingMessage` plain object, not Web `Headers.get()`).
  - However, `@tinacms/auth` also exports `isUserAuthorized({ clientID, token })`, which makes a standard Web `fetch('https://identity.tinajs.io/v2/apps/${clientID}/currentUser', { headers: { authorization: token } })` and returns `TinaCloudUser | undefined` (`{ verified, enabled, role, ... }`). Wrapping that in an App Router `route.ts` or a Cloudflare Pages Function / Worker takes ~10 lines.
- **Hybrid coexistence (`app/` + `pages/api/s3/[...media].ts`)**:
  - Per [Next.js App Router Migration](https://nextjs.org/docs/app/guides/migrating/app-router-migration) and [Pages Router API Routes](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) docs, `app/` and `pages/api/*` coexist cleanly in Next.js 15/16 when deployed to a Node/serverless host.
  - **Important**: Per Next.js docs, *"`pages/api` API Routes can't be used with static exports (`output: 'export'`)"*. If deploying as a static export to Cloudflare Pages (see Section 4), replace `pages/api/s3/[...media].ts` with a ~90-line Cloudflare Pages Function at `functions/api/s3/[[media]].ts` implementing the exact same 3 HTTP operations (`GET ?key=...` presigned PUT, `GET` list, `DELETE /:key`).

### 2.2 Cloudflare R2 S3-Compatibility Verification

Checked every S3 SDK call in [`packages/next-tinacms-s3/src/handlers.ts`](https://github.com/tinacms/tinacms/blob/main/packages/next-tinacms-s3/src/handlers.ts) against [Cloudflare R2 S3 API Compatibility](https://developers.cloudflare.com/r2/api/s3/api/) and [Cloudflare R2 AWS SDK v3 docs](https://developers.cloudflare.com/r2/examples/aws/aws-sdk-js-v3/) (updated Dec 8, 2026):

| Check | Status | Primary-Source Evidence |
|---|---|---|
| **Canned ACLs (`x-amz-acl: public-read`)** | **PASS (safe!)** | R2 explicitly rejects/does not support `x-amz-acl` (`❌ ACL` in [R2 S3 API docs](https://developers.cloudflare.com/r2/api/s3/api/)). Although [Tina's S3 docs](https://tina.io/docs/reference/media/external/s3) (Sep 18, 2025) still tell users to enable S3 ACLs, **`handlers.ts:319–329` sends NO `ACL` parameter** in `PutObjectCommand` — only `{ Bucket, Key, ContentType }`. |
| **AWS SDK v3.729+ CRC32 Checksum Quirk** | **PASS (fixed!)** | `next-tinacms-s3@24.0.5` depends on `@aws-sdk/client-s3@^3.744.0`, which defaults to automatic CRC32 checksums that break browser presigned PUTs on R2. **`handlers.ts:48–52` explicitly sets `requestChecksumCalculation: config.config.requestChecksumCalculation ?? 'WHEN_REQUIRED'`** to prevent this. |
| **S3 Operations Used** | **PASS** | `HeadObjectCommand` (`handlers.ts:287`), `ListObjectsCommand` v1 with `Delimiter`/`Prefix`/`Marker`/`MaxKeys` (`handlers.ts:183–191`), `PutObjectCommand` via `getSignedUrl` (`handlers.ts:319–329`), and `DeleteObjectCommand` (`handlers.ts:268–272`) are all ✅ supported in [R2 S3 API Compatibility](https://developers.cloudflare.com/r2/api/s3/api/). |
| **`endpoint`, `region`, `cdnUrl`** | **PASS** | `S3Client` accepts `region: 'auto'`, `endpoint: 'https://<ACCOUNT_ID>.r2.cloudflarestorage.com'`, and `createMediaHandler(config, { cdnUrl: 'https://media.ilindenche.net' })` (`handlers.ts:66–69`). |
| **R2 Bucket CORS Policy** | **REQUIRED** | Because `S3MediaStore.persist()` (`s3-media-store.ts:587–593`) uploads directly from the browser via `fetch(signedUrl, { method: 'PUT', headers: { 'Content-Type': ... } })`, R2 **must** configure a CORS rule allowing `PUT` and `Content-Type` from `https://ilindenche.net` (plus preview/localhost origins) per [Cloudflare R2 Configure CORS](https://developers.cloudflare.com/r2/buckets/cors/). |
| **Custom Domain `media.ilindenche.net` DNS Requirement** | **CRITICAL CAVEAT** | Per [Cloudflare R2 Public Buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/) (Dec 6, 2026), an R2 Custom Domain requires the apex domain (`ilindenche.net`) to be a zone in the Cloudflare account — either Full DNS Setup (authoritative nameservers on Cloudflare) or Partial (CNAME) Setup. Per [Cloudflare CNAME Setup (Partial)](https://developers.cloudflare.com/dns/zone-setups/partial-setup/) (Oct 15, 2026), **Partial Setup is unavailable on Free/Pro (Business $200+/mo or Enterprise only)**. Therefore, at $0/mo, **`ilindenche.net` MUST move its nameservers to Cloudflare Free DNS** (a CNAME record at the existing Bulgarian hosting provider will NOT work for R2 Custom Domains!). |
| **Cloudflare R2 Free Tier** | **PASS** | Per [Cloudflare R2 Pricing](https://developers.cloudflare.com/r2/pricing/) (Dec 8, 2026): **10 GB-month/mo Standard storage**, **1M Class A ops/mo** (`PutObject`, `ListObjects`), **10M Class B ops/mo** (`GetObject`, `HeadObject`), **Free `DeleteObject`**, and **$0 egress**. (Note: standard overage increases from $0.015 to $0.0185/GB-month in 2027, still $0 within the 10 GB free tier.) |

#### Subtle Bugs / Quirks Found in `next-tinacms-s3@24.0.5` Source
1. **Duplicate filename rejection (`handlers.ts:111–113`)**: `keyExists()` returns HTTP `400 { message: 'key already exists' }` with no auto-renaming. If a teacher uploads `menu.pdf` or `IMG_0001.jpg` twice into the same folder, the upload fails unless our custom `MediaStore` auto-prefixes/suffixes filenames (e.g., timestamp or short slug).
2. **Hardcoded 2-second sleep per file (`s3-media-store.ts:610–612`)**: `persist()` awaits `setTimeout(resolve, 2000)` sequentially after **each** file. Uploading a 20-photo `GalleryAlbum` (`Албум`) adds 40 seconds of artificial delay unless overridden.
3. **Post-upload `id` mismatch (`s3-media-store.ts:622` vs. `handlers.ts:344`)**: Right after upload, `persist()` returns `id: safeName` (omitting `directory` and `mediaRoot`), whereas `listMedia()` returns `id: file.Key`. Deleting a newly uploaded file inside a subdirectory before refreshing the list can send the wrong key.
4. **Cyrillic filenames (`packages/tinacms/src/toolkit/components/media/utils.ts`)**: `sanitizeFilename()` normalizes to NFC and preserves Unicode/Cyrillic letters (only replacing spaces and `[<>:"|?*#%&]` with `-`). R2 and modern browsers support UTF-8 keys, though optional Bulgarian→Latin transliteration in our custom `MediaStore` produces cleaner, shareable URLs for `Документ` PDFs.
5. **AWS SDK v3 in Cloudflare Workers (`DOMParser` error)**: If running `@aws-sdk/client-s3` inside a Cloudflare Worker/Pages Function instead of Node, [Cloudflare R2 AWS SDK v3 docs](https://developers.cloudflare.com/r2/examples/aws/aws-sdk-js-v3/) note that XML-parsing commands (`ListObjects*`) fail with `ReferenceError: DOMParser is not defined` unless `@aws-sdk/xml-builder` is aliased to `@aws-sdk/xml-builder/dist-cjs/index.js` — OR better yet, use Cloudflare Workers' **native R2 binding** (`env.MEDIA_BUCKET.list()` / `.head()` / `.delete()`) plus `aws4fetch` for presigned PUT URLs.

### 2.3 PDF Uploads & Selection in TinaCMS Media Manager

**Verdict: PASS (First-class support in `tinacms@3.15.2` + `next-tinacms-s3@24.0.5`).**

- **Server-side allowlist**: [`packages/next-tinacms-s3/src/upload-content-type.ts:760`](https://github.com/tinacms/tinacms/blob/main/packages/next-tinacms-s3/src/upload-content-type.ts) explicitly maps `pdf: 'application/pdf'`. [`upload-type.ts`](https://github.com/tinacms/tinacms/blob/main/packages/next-tinacms-s3/src/upload-type.ts) only blocks active document/script extensions (`html`, `xml`, `js`, etc.) — PDFs are allowed.
- **Default Media Manager `accept` list**: [`packages/tinacms/src/toolkit/components/media/utils.ts:7–28`](https://github.com/tinacms/tinacms/blob/main/packages/tinacms/src/toolkit/components/media/utils.ts) defines `DEFAULT_MEDIA_UPLOAD_TYPES`, which explicitly includes `'application/pdf'` (alongside Word/Excel MIME types and `image/*`).
- **Per-field `accept: 'pdf'` restriction**: [`packages/@tinacms/schema-tools/src/types/index.ts:302–435`](https://github.com/tinacms/tinacms/blob/main/packages/%40tinacms/schema-tools/src/types/index.ts) adds first-class `accept` and `uploadDir` options directly on `type: 'image'` fields (confirmed in [Overriding Accepted Media Types](https://tina.io/docs/reference/media/overriding-accepted-media-types)):
  - `MEDIA_CATEGORIES`: `image` (`jpg, jpeg, png, gif, webp, svg, avif, ico`), `document` (`pdf, json, csv, txt`), `video`, `audio`.
  - Schema fields for **`Документ` (`Document`)** can declare `type: 'image', accept: 'pdf', uploadDir: (values) => ...` — this filters both the Media Manager browser and the native file picker strictly to `.pdf` files, while photo fields (`Събитие`, `Албум`) declare `type: 'image', accept: 'image'`.
- **UI preview for selected PDFs**: [`packages/tinacms/src/toolkit/fields/components/image-upload/image-upload.tsx:44–91`](https://github.com/tinacms/tinacms/blob/main/packages/tinacms/src/toolkit/fields/components/image-upload/image-upload.tsx) checks `isImage(src)` — when false (such as `.pdf`), it renders `<StyledFile src={src} />` (a Lucide `<File />` icon + truncated path) instead of a broken `<img>` tag.

### 2.4 Image Resizing (~1600px) & Serverless Payload Limits

- **Vercel's 4.5 MB payload limit does NOT block `next-tinacms-s3` uploads**:
  - Per [Vercel Functions Limits](https://vercel.com/docs/functions/limitations), Vercel Functions enforce a **4.5 MB request body limit** on Hobby (returning `413: FUNCTION_PAYLOAD_TOO_LARGE`; the 20 MiB opt-in beta requires 4 GB Performance memory on Pro/Enterprise).
  - Because `next-tinacms-s3@24.0.5` uses **presigned PUT URLs** (`GET /api/s3/media/upload_url` → direct browser `PUT` to R2), file bytes **never pass through the Next.js API route**. A 12 MB phone photo or 25 MB municipal budget PDF uploads directly to R2 without hitting any serverless body limit.
- **Why server-side `sharp` on upload is the wrong pattern here**:
  - Routing uploads through an API route so `sharp` can resize them would re-introduce the 4.5 MB Vercel limit (and would exceed Cloudflare Workers Free's 10 ms CPU / 128 MB RAM limits, plus `sharp` native binaries don't run on Cloudflare Workers).
- **Recommended $0/month resize strategy — Client-side resize in a `TinaCloudS3MediaStore` subclass**:
  - `tina/config.ts` supports custom stores via `media.loadCustomStore` ([`@tinacms/schema-tools/src/types/index.ts:1023`](https://github.com/tinacms/tinacms/blob/main/packages/%40tinacms/schema-tools/src/types/index.ts)).
  - Subclass `TinaCloudS3MediaStore` (or build a lightweight ~60-line `R2MediaStore`) and override `persist(media)` to:
    1. Pass PDFs (`application/pdf`) and SVGs through untouched.
    2. For raster images (`image/jpeg`, `image/png`, `image/webp`), decode via `createImageBitmap(file)` (handles EXIF orientation in modern browsers), scale proportionally to max **1600px** on the longest edge, and re-encode via `OffscreenCanvas` / `HTMLCanvasElement` to WebP (or JPEG quality `0.82`).
    3. **Privacy & budget bonuses**: Automatically strips EXIF/GPS camera metadata from kindergarten children's photos before upload, shrinks 8–12 MB smartphone photos to ~150–350 KB (keeping the site well under R2's 10 GB free storage for years), avoids duplicate-key collisions via unique prefixes/suffixes, and removes the unnecessary 2-second per-file sleep.
  - **Optional secondary layer**: [Cloudflare Image Transformations Free](https://developers.cloudflare.com/images/pricing/) (Dec 8, 2026) includes **5,000 unique transformations/month** on R2 images with zero overage billing (`onerror=redirect` falls back to the 1600px original if ever exceeded). Not required if client-side upload resizing is in place, but available at $0/mo if responsive srcset thumbnails are desired.

**Verdict (Q2): CAVEAT (PASS with client-side resize subclass, R2 CORS, full Cloudflare DNS for `media.ilindenche.net`, and either hybrid Pages API route or Cloudflare Pages Function).**

---

## 3. Vercel Hobby Terms of Service for a Sofia Municipal Kindergarten

Verified directly from [Vercel Terms of Service](https://vercel.com/legal/terms) (effective Oct 19, 2026; see [changelog](https://vercel.com/changelog/updates-to-hobby-and-pro-terms-of-service)), [Vercel Hobby Plan docs](https://vercel.com/docs/plans/hobby), [Vercel Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines) (Nov 12, 2026), and [Vercel Acceptable Use Policy](https://vercel.com/legal/acceptable-use-policy) (Apr 21, 2026):

1. **Strict Personal / Non-Commercial Restriction ([Vercel ToS §4 — Hobby Plan](https://vercel.com/legal/terms))**:
   > *"You shall only use the Services under a Hobby plan for your personal or non-commercial use. ... We reserve the right to disable or remove any Project or website deployment on the Hobby plan with or without notice at our sole discretion. We may shut down and terminate projects or deployments using the Hobby plan without notice for any reason or no reason."*
2. **Paid Developer / Agency Work Is Strictly Prohibited**:
   - Under Vercel's non-commercial enforcement criteria (as consistently clarified by Vercel staff in the [Vercel Community](https://community.vercel.com/)), **commercial use includes financial gain by *anyone* involved in producing or maintaining the site** — including a paid freelancer, contractor, or agency building a site for a public or non-profit client. If the developer receives any compensation for building or hosting `ilindenche.net`, Hobby is a direct ToS violation (Vercel Pro is $20/mo).
3. **Even If 100% Pro Bono (Unpaid Volunteer)**:
   - While volunteer-built sites for non-profits with zero financial gain have historically been tolerated by Vercel staff on Hobby, **an official Sofia municipal public institution's primary website** (`ДГ 52 „Илинденче“`, operated daily by salaried municipal staff with legally mandated public disclosures — *Профил на купувача*, budget reports, accessibility statement) sits in an **unacceptable ToS and operational gray area**:
     - **No-notice termination & zero support**: ToS §4 grants Vercel unilateral takedown rights with zero notice; Hobby includes no email support ([Vercel Hobby Plan](https://vercel.com/docs/plans/hobby)).
     - **Hard 30-day pause on quota overrun**: Per [Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines), exceeding any Hobby cap (e.g., 5,000 image transformations/mo, 100 GB Fast Data Transfer, 10 GB Fast Origin Transfer) can pause the Hobby team for up to 30 days without auto-resuming.
     - **Default AI Model Training Opt-In ([Vercel ToS §3](https://vercel.com/legal/terms))**: On Hobby, *"you agree that we may use Your Content to train our artificial intelligence ('AI') and machine learning models, and we may share Your Content with third parties..."* unless manually opted out in Team settings — a poor compliance posture for a public EU/Bulgarian municipal kindergarten site publishing photos of children and official documents under GDPR.
     - **No third-party access sharing ([Vercel AUP §2](https://vercel.com/legal/acceptable-use-policy))**: Prohibits making Services available to third parties / reselling; Hobby has no team RBAC ([Vercel Hobby Plan](https://vercel.com/docs/plans/hobby)).

**Verdict (Q3): BLOCKER — Do NOT use Vercel Hobby for `ilindenche.net`.**

---

## 4. Verified $0/Month Alternatives & Recommended Architecture

### 4.1 Hosting Alternatives (Replacing Vercel Hobby at $0/month)

| Platform | Commercial / Municipal Allowed on Free? | Key Free Limits | Verdict for `ilindenche.net` |
|---|---|---|---|
| **Cloudflare Pages (Next.js `output: 'export'`) + 1 Pages Function (`/api/s3/[[media]].ts`)** | **YES** — [Cloudflare Self-Serve Subscription Agreement](https://www.cloudflare.com/terms/) has **no non-commercial restriction** on Free. *(Note §2.2.1: avoid signing up secretly on behalf of a third party — ideally register/co-own the account cleanly for the kindergarten.)* | **Unlimited** static requests & bandwidth; **500 builds/mo**; **20,000 files** (25 MiB max); **2,000 static 301 redirects** (`_redirects`); Functions share Workers Free (**100,000 req/day**, 10 ms CPU/req — network I/O wait does not count toward CPU); **100 MB** max request body ([Pages Limits](https://developers.cloudflare.com/pages/platform/limits/), [Workers Limits](https://developers.cloudflare.com/workers/platform/limits/)). | **RECOMMENDED ($0/mo).** Zero Vercel ToS risk, zero SSR CPU risk, consolidates DNS + Hosting + R2 in one account. Officially documented by TinaCMS ([Deploying to Cloudflare Pages](https://tina.io/docs/tinacloud/deployment-options/cloudflare-pages), May 15, 2026) — `useTina()` visual editing works fully client-side! |
| **Cloudflare Workers + `@opennextjs/cloudflare` (Full Next.js SSR)** | **YES** | **64 MiB** Worker size on Free ([Workers Limits](https://developers.cloudflare.com/workers/platform/limits/), Nov 25, 2026 — note OpenNext troubleshooting docs still cite the old 3 MiB cap); **100,000 req/day**; **unlimited static assets**; **10 ms CPU/req** on Free. | **CAVEAT.** Officially documented by TinaCMS ([Deploying to Cloudflare Workers](https://tina.io/docs/tinacloud/deployment-options/cloudflare-workers), Jul 10, 2026), **but** Cloudflare's own docs warn SSR typically consumes **10–20 ms CPU** (risking `Error 1102` unless paying $5/mo for Workers Paid). Unnecessary complexity since `ilindenche.net` needs no SSR. |
| **Netlify Free** | **YES** | **300 usage credits/month total pool**: 15 credits/production deploy, 20 credits/GB bandwidth, 2 credits/10k requests ([netlify.com/pricing](https://www.netlify.com/pricing/)). | **NOT RECOMMENDED.** 15 credits/deploy caps the site to **<20 deploys/month** before bandwidth/requests — too tight for weekly menu + event + document publishing by 2 staff members. |
| **GitHub Pages** | Public repos free | Static only; no serverless route for R2 presigned URLs; no native 301 redirects. | **NOT RECOMMENDED** (breaks 301 redirect map and requires a separate Cloudflare Worker anyway). |

#### How Next.js Static Export + Cloudflare Pages Function Replaces `next-tinacms-s3`'s Server Route
- Public site: Next.js App Router with `output: 'export'` and `images: { unoptimized: true }` (per [TinaCloud Cloudflare Pages docs](https://tina.io/docs/tinacloud/deployment-options/cloudflare-pages)). Every page is pre-rendered HTML at build time; `useTina()` provides full live visual editing in `/admin`.
- Media API: Replace `pages/api/s3/[...media].ts` with a single Cloudflare Pages Function at `functions/api/s3/[[media]].ts` (or a Workers Static Assets entrypoint):
  1. **Auth**: Call `fetch('https://identity.tinajs.io/v2/apps/${env.NEXT_PUBLIC_TINA_CLIENT_ID}/currentUser', { headers: { authorization } })` (identical to [`@tinacms/auth` `isUserAuthorized`](https://github.com/tinacms/tinacms/blob/main/packages/%40tinacms/auth/src/index.ts)) and verify `user?.verified === true`.
  2. **List & Delete**: Use Cloudflare's **native R2 binding** (`env.MEDIA_BUCKET.list()`, `.head()`, `.delete()`) — zero AWS SDK XML `DOMParser` issues and ~1 ms CPU time.
  3. **Presigned PUT**: Generate SigV4 presigned PUT URLs using lightweight `aws4fetch` (recommended by [Cloudflare R2 AWS SDK docs](https://developers.cloudflare.com/r2/examples/aws/aws-sdk-js-v3/)) or `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` with `requestChecksumCalculation: 'WHEN_REQUIRED'`.
  4. **Client**: Keep `TinaCloudS3MediaStore` subclass (client-side ≤1600px image resize + EXIF strip + collision-safe filenames + instant PDF pass-through) talking to `/api/s3/media`.

### 4.2 CMS Alternatives at $0/Month (If TinaCloud's 2-Seat Cap Becomes a Blocker)

| CMS | Free Cost & Seats | Staff Login Requirement | Cloudflare R2 & PDF Support | Visual Editing & Trade-offs |
|---|---|---|---|---|
| **TinaCloud Free** *(Recommended baseline)* | **$0 forever**, 2 users max, unlimited docs/collections, 100 GB/mo | Email/password (no GitHub account needed) | Via custom `/api/s3` + R2; first-class `accept: 'pdf'` | Best live visual preview for non-technical teachers. Trade-off: 2-seat hard cap (Developer exits post-launch; Headmistress must be Owner). |
| **TinaCMS Self-Hosted** ([docs](https://tina.io/docs/self-hosted/overview)) | **$0** (Apache 2.0 + MongoDB Atlas/Upstash free tier + Auth.js/Clerk) | Email/password (no GitHub account) | Via `/api/s3` + R2 | Unlimited seats, keeps Tina visual editing. Trade-off: adds database + auth + GraphQL serverless backend maintenance; loses TinaCloud search & runtime branch switching ([FAQ Q6](https://tina.io/docs/tinacloud/alpha-faq)). |
| **Sveltia CMS** ([sveltiacms.app](https://sveltiacms.app/), MIT) | **$0 forever**, unlimited users | **Requires GitHub account + repo write access** ([GitHub backend docs](https://sveltiacms.app/docs/backends/github)) | **Built-in native Cloudflare R2 support** (direct browser SigV4, no backend API route!) + built-in client-side image optimization ([R2 docs](https://sveltiacms.app/docs/media/cloudflare-r2)) | Out of beta, pure static SPA, excellent i18n. Trade-off: teachers must manage GitHub accounts + enter R2 Secret Access Key once in UI; no side-by-side Next.js visual editing. |
| **Sanity Free** ([sanity.io/pricing](https://www.sanity.io/pricing)) | **$0 forever**, **20 seats**, 10k docs, **100 GB assets & 100 GB bandwidth/mo**, 250k API + 1M CDN req/mo | Email / Google / GitHub (Sanity account) | Built-in 100 GB asset CDN (images + PDFs — no R2 needed!) | Live visual editing & real-time updates without full rebuilds; commercial use allowed. Trade-off: content lives in Sanity's proprietary Content Lake (public dataset only on Free; only Admin + Viewer roles), not Git Markdown. |
| **Keystatic (GitHub mode)** ([docs](https://keystatic.com/docs/github-mode), MIT) | **$0 forever**, unlimited users | **Requires GitHub account + repo write access** | Repo-based media only (no native R2/S3 adapter — galleries/PDFs bloat Git) | Polished Next.js-native UI. Trade-off: GitHub login friction + no R2 media store. |
| **Pages CMS** ([pagescms.org](https://pagescms.org/), MIT) | **$0 forever**, unlimited users (hosted or self-hostable on Cloudflare Workers) | **Requires GitHub account + repo write access** | Repo-based media only (no native R2/S3 adapter) | Very approachable UI for non-technical editors. Trade-off: GitHub login friction + Git repo media bloat. |

---

## 5. Actionable Recommendations for Planning Map (`#1`)

1. **Replace Vercel Hobby with Cloudflare Pages (`output: 'export'`) + 1 Pages Function (`/api/s3/[[media]].ts`)**:
   - Resolves the **Vercel Hobby ToS BLOCKER** completely at $0/month.
   - Eliminates SSR CPU-limit risk while keeping full Next.js App Router DX, client-side TinaCMS visual editing (`useTina()`), and `_redirects` for the 100% 301 redirect map.
2. **Keep TinaCloud Free (2 seats) — enforce Owner onboarding order**:
   - Headmistress / official kindergarten email registers the TinaCloud account as **Owner** (Seat 1) from day one.
   - Developer joins as **Org/Project Admin** (Seat 2) during build/testing, connects the `Tina.io` GitHub App, then exits Seat 2 post-launch so the second teacher takes Seat 2.
3. **Plan full Cloudflare Free DNS delegation in the hosting outreach ticket**:
   - Because R2 Custom Domains (`media.ilindenche.net`) cannot use Partial CNAME setup on Cloudflare Free, the hosting outreach must request **nameserver delegation to Cloudflare Free DNS** (safe since staff email does not use `@ilindenche.net`; still preserve any existing MX/TXT records verbatim during cutover).
4. **Build a thin `IlindencheR2MediaStore` (subclassing `TinaCloudS3MediaStore`)**:
   - Client-side resize raster images to **≤1600px** WebP/JPEG via Canvas (stripping EXIF/GPS metadata from children's photos), pass PDFs untouched, auto-deduplicate filenames (avoiding `400 key already exists`), and remove the 2-second per-file artificial delay.
   - Use TinaCMS v3's native `type: 'image'` with `accept: 'pdf'` for `Документ` (`Document`) fields and `accept: 'image'` for `Събитие` (`EventPost`) / `Албум` (`GalleryAlbum`) fields.

---

## Primary Sources Cited

- TinaCMS Pricing JSON (`tinacms/tina.io`): https://github.com/tinacms/tina.io/blob/main/content/main/pricing.json & https://tina.io/pricing
- Tina.io Terms of Service (§1.3.1 Agencies & Collaborators, modified Nov 11, 2026): https://tina.io/terms-of-service
- TinaCloud Docs — Overview, Projects, Registration, Organizations, Users, Editorial Workflow, FAQ:
  - https://tina.io/docs/tinacloud/overview
  - https://tina.io/docs/tinacloud/dashboard/projects
  - https://tina.io/docs/tinacloud/dashboard/registration
  - https://tina.io/docs/tinacloud/dashboard/organizations
  - https://tina.io/docs/tinacloud/dashboard/users
  - https://tina.io/docs/tinacloud/editorial-workflow
  - https://tina.io/docs/tinacloud/alpha-faq
- TinaCloud Deployment Docs (Cloudflare Pages & Workers):
  - https://tina.io/docs/tinacloud/deployment-options/cloudflare-pages
  - https://tina.io/docs/tinacloud/deployment-options/cloudflare-workers
- TinaCMS Package Source Code (`tinacms/tinacms` — `next-tinacms-s3@24.0.5`, `@tinacms/auth@1.1.5`, `tinacms@3.15.2`):
  - https://github.com/tinacms/tinacms/blob/main/packages/next-tinacms-s3/src/handlers.ts
  - https://github.com/tinacms/tinacms/blob/main/packages/next-tinacms-s3/src/s3-media-store.ts
  - https://github.com/tinacms/tinacms/blob/main/packages/next-tinacms-s3/src/s3-tina-cloud-media-store.ts
  - https://github.com/tinacms/tinacms/blob/main/packages/next-tinacms-s3/src/upload-content-type.ts
  - https://github.com/tinacms/tinacms/blob/main/packages/next-tinacms-s3/src/upload-type.ts
  - https://github.com/tinacms/tinacms/blob/main/packages/%40tinacms/auth/src/index.ts
  - https://github.com/tinacms/tinacms/blob/main/packages/%40tinacms/schema-tools/src/types/index.ts
  - https://github.com/tinacms/tinacms/blob/main/packages/tinacms/src/toolkit/components/media/utils.ts
  - https://github.com/tinacms/tinacms/blob/main/packages/tinacms/src/toolkit/fields/components/image-upload/image-upload.tsx
- TinaCMS S3 & Media Docs:
  - https://tina.io/docs/reference/media/external/s3
  - https://tina.io/docs/reference/media/overriding-accepted-media-types
  - https://tina.io/docs/self-hosted/overview
- Next.js Official Docs (Hybrid App + Pages Router & API Routes):
  - https://nextjs.org/docs/app/guides/migrating/app-router-migration
  - https://nextjs.org/docs/pages/building-your-application/routing/api-routes
- Vercel Legal & Limits Docs:
  - https://vercel.com/legal/terms
  - https://vercel.com/legal/acceptable-use-policy
  - https://vercel.com/changelog/updates-to-hobby-and-pro-terms-of-service
  - https://vercel.com/docs/plans/hobby
  - https://vercel.com/docs/limits/fair-use-guidelines
  - https://vercel.com/docs/functions/limitations
- Cloudflare Official Docs & Terms:
  - https://www.cloudflare.com/terms/
  - https://developers.cloudflare.com/r2/api/s3/api/
  - https://developers.cloudflare.com/r2/examples/aws/aws-sdk-js-v3/
  - https://developers.cloudflare.com/r2/buckets/cors/
  - https://developers.cloudflare.com/r2/buckets/public-buckets/
  - https://developers.cloudflare.com/r2/pricing/
  - https://developers.cloudflare.com/dns/zone-setups/partial-setup/
  - https://developers.cloudflare.com/images/pricing/
  - https://developers.cloudflare.com/pages/platform/limits/
  - https://developers.cloudflare.com/workers/platform/limits/
  - https://developers.cloudflare.com/workers/platform/pricing/
  - https://opennext.js.org/cloudflare
- Alternative CMS & Hosting Official Sources:
  - https://sveltiacms.app/docs/media/cloudflare-r2 & https://sveltiacms.app/docs/backends/github
  - https://www.sanity.io/pricing
  - https://keystatic.com/docs/github-mode
  - https://github.com/pages-cms/pages-cms
  - https://www.netlify.com/pricing/
