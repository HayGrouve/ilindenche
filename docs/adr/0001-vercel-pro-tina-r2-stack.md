---
status: accepted
---

# Vercel Pro, Next.js App Router, TinaCloud Free, and Cloudflare R2 Stack

ДГ 52 „Илинденче“ (`ilindenche.net`) will run on **Next.js (App Router)** hosted on **Vercel Pro** (upgraded from Hobby before launch), with **TinaCMS + TinaCloud Free** for Git-backed visual editing, **Cloudflare R2** (`media.ilindenche.net`) for images and PDFs, and **Cloudflare Free DNS** for `ilindenche.net`.

## Considered Options

- **Vercel Hobby ($0/mo)**: Rejected — Vercel ToS §4 restricts Hobby to personal/non-commercial use with no-notice takedown, 30-day hard pauses, and default AI Model Training opt-in, which is unacceptable for an official Sofia municipal kindergarten.
- **Cloudflare Pages (`output: 'export'`) + Pages Function ($0/mo)**: Viable zero-cost alternative, passed over because the developer is already moving to **Vercel Pro**, which keeps full Next.js routing, native `next-tinacms-s3`, and unified Vercel workflow without maintaining a custom Cloudflare Pages media function.
- **Sanity Free (20 seats, 100 GB assets)**: Viable fallback if the kindergarten ever needs 3+ CMS editors, passed over to keep content in plain Git Markdown/JSON with zero CMS vendor lock-in.

## Consequences

- **Hybrid Pages API route**: Because `next-tinacms-s3` (`createMediaHandler`) and `@tinacms/auth` (`isAuthorized`) are Pages Router only, the app uses Next.js App Router everywhere except one route (`pages/api/s3/[...media].ts`). Uploads use direct browser → R2 presigned PUTs (bypassing Vercel's 4.5 MB body limit) with no ACL headers and native PDF support (`accept: 'pdf'`).
- **Client-side media preprocessing**: Subclass `TinaCloudS3MediaStore` (`IlindencheR2MediaStore`) to resize raster images to ≤1600px WebP/JPEG in the browser (stripping EXIF/GPS metadata from children's photos for GDPR compliance), pass PDFs untouched, auto-deduplicate filenames, and remove the hardcoded 2-second per-file delay.
- **Mandatory TinaCloud onboarding order**: TinaCloud Free has a hard 2-seat cap and no self-service Owner transfer. The **headmistress / kindergarten email must register as Owner (Seat 1)** first and invite the developer as Admin (Seat 2) during build/testing; post-launch, the developer exits Seat 2 (retaining full Git/CI deploy access) so the second teacher takes Seat 2.
- **Cloudflare Free DNS delegation**: Attaching `media.ilindenche.net` to R2 on Cloudflare Free requires `ilindenche.net` as a full Cloudflare DNS zone (partial CNAME setup is Business/Enterprise-only). Point apex/`www` records to Vercel as **DNS-only (grey cloud)** and preserve any existing MX/TXT records verbatim.
