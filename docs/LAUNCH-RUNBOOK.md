# ДГ № 52 „Илинденче“ (`ilindenche.net`) — Staging, DNS Cutover & Launch Runbook

> **Issue:** [HayGrouve/ilindenche#15](https://github.com/HayGrouve/ilindenche/issues/15) · **Map:** [#1](https://github.com/HayGrouve/ilindenche/issues/1)  
> **Key principle:** Keep `https://ilindenche.net/` (the old site on SuperHosting) **100% untouched and live** throughout development, media migration, and staff training. Only switch DNS when everything is verified on staging.

---

## Phase 1 — Zero-DNS Staging (No Changes to `ilindenche.net` Yet)

You can upload all migrated media, deploy a live preview on Vercel, and train the headmistress in TinaCMS **without touching `ilindenche.net` DNS at all**.

### 1.1 Provision Cloudflare R2 with a Public Development URL (`*.r2.dev`)
1. In your Cloudflare dashboard → **R2 Object Storage** → **Create bucket** (e.g. `ilindenche-media`, location: Eastern Europe / WNAM auto).
2. Open the bucket → **Settings** → **Public Development URL** → **Enable** → copy the generated URL (`https://pub-<id>.r2.dev`).
3. In the same bucket → **Settings → CORS Policy**, add:
   ```json
   [
     {
       "AllowedOrigins": [
         "http://localhost:3000",
         "https://*.vercel.app",
         "https://ilindenche.net",
         "https://www.ilindenche.net"
       ],
       "AllowedMethods": ["GET", "PUT", "HEAD"],
       "AllowedHeaders": ["Content-Type", "Authorization"],
       "ExposeHeaders": ["ETag"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
4. Under **R2 → Manage R2 API Tokens**, create an API token with **Object Read & Write** scoped to `ilindenche-media`.
5. Copy `.env.example` to `.env.local` and fill in `S3_BUCKET`, `S3_REGION=auto`, `S3_ENDPOINT`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, and set:
   ```env
   NEXT_PUBLIC_S3_CDN_URL=https://pub-<id>.r2.dev
   ```
6. Upload all 108 staged media files (36 PDFs + 2 Google Drive admissions PDFs + 70 deduplicated EXIF-stripped photos):
   ```bash
   pnpm run r2:upload -- --dry-run
   pnpm run r2:upload -- --patch-content
   ```
   - `content/**` continues storing canonical `https://media.ilindenche.net/...` paths in Git, while `src/lib/content.ts` and `src/lib/redirects.ts` automatically rewrite them to `NEXT_PUBLIC_S3_CDN_URL` (`https://pub-<id>.r2.dev`) during staging!
   - Commit the patched event/project/album image references to a branch and merge.

### 1.2 TinaCloud Free Onboarding (Mandatory Seat Order — ADR-0001)
TinaCloud Free allows **2 users maximum** and has no self-service Owner transfer:
1. **Headmistress (Seat 1 — Owner):** Registers a TinaCloud Free account using the kindergarten's official email (`info-2206985@edu.mon.bg` — no GitHub account required).
2. **Headmistress invites Developer (Seat 2 — Admin):** From TinaCloud Organization → Users, she invites you as Admin.
3. **Connect Repo:** You install the `Tina.io` GitHub App on `HayGrouve/ilindenche`, create the project (`main` branch), and copy `NEXT_PUBLIC_TINA_CLIENT_ID` and `TINA_TOKEN` into `.env.local` and Vercel environment variables.
   - In the TinaCloud project settings, list every address from which someone opens `/admin` under **Site URL(s)** (origin only, with `https://`): `http://localhost:3000` and `https://ilindenche.vercel.app` now, `https://ilindenche.net` before launch (step 3.1). From any other address the login fails with "Invalid Site URL".
4. **Update Vercel Build Command:** Set Vercel Build Command to `pnpm tina:build && pnpm build` so `/admin` is built and deployed alongside Next.js.

5. **Check that a failed save is noticed.** The site is not rebuilt when a saved value breaks the build, and Vercel's failure email goes to the author of the change, which for a CMS save may be the TinaCloud app. Before staff start using the editor, make one save fail on purpose and confirm that the developer is told:
   - In Vercel, temporarily change `TINA_TOKEN` (Production) to a wrong value: the next build will fail, and the live site stays as it is. Keep the real value at hand in the TinaCloud dashboard.
   - In `/admin`, save a small harmless change, so that the failed deploy comes from a CMS save.
   - The developer must get an email or a notification within a few minutes. If not, turn on deployment failure notifications for the developer in Vercel and repeat.
   - Put the real `TINA_TOKEN` back, redeploy, and confirm that the change appears on the site.
   - Fill in the help contact at the end of [`docs/CMS-GUIDE-BG.md`](./CMS-GUIDE-BG.md).

### 1.3 Preview Deploy & Staff Review
- Deploy to Vercel's default `*.vercel.app` URL.
- Share the staging URL with the headmistress and second teacher to review every page, verify `/sedmichno-menyu` (including the „Поставете от Word“ paste helper & print sheet), and walk through the staff checklist ([`docs/STAFF-CHECKLIST-BG.md`](./STAFF-CHECKLIST-BG.md)).

---

## Phase 2 — Hosting Provider Email (SuperHosting DNS Delegation)

Send this email **only when you are ready to prepare for launch**. Staff email does **not** use `@ilindenche.net` (runs on `@edu.mon.bg`), so delegating DNS carries zero staff email risk. Still, we request preserving any existing TXT/MX records verbatim just in case.

> **До:** поддръжка на SuperHosting / текущия доставчик на домейна `ilindenche.net`  
> **Относно:** Заявка за смяна на DNS сървърите (nameservers) за домейна `ilindenche.net` (ДГ № 52 „Илинденче“)
>
> Здравейте,
>
> Пишем Ви от името на Детска градина № 52 „Илинденче“ – София във връзка с предстоящото обновяване на официалния ни уебсайт **ilindenche.net**.
>
> Бихме желали да направим следните две стъпки:
>
> 1. **Смяна на DNS сървърите (Nameservers)** на домейна `ilindenche.net`, така че управлението на DNS записите да премине към Cloudflare (без да се спира текущият хостинг преди окончателното прехвърляне):
>    - Nameserver 1: `[ПОПЪЛНЕТЕ ОТ CLOUDFLARE — напр. xxxx.ns.cloudflare.com]`
>    - Nameserver 2: `[ПОПЪЛНЕТЕ ОТ CLOUDFLARE — напр. yyyy.ns.cloudflare.com]`
> 2. *(По избор, за дългосрочно управление)* Моля да ни изпратите информация как можем да прехвърлим регистрацията на домейна `ilindenche.net` в клиентски профил, управляван директно от ДГ № 52 „Илинденче“ (вкл. код за трансфер / EPP код, когато сме готови).
>
> **Важно:** Преди промяната на DNS сървърите, моля да ни изпратите списък (експорт) на всички текущи DNS записи за `ilindenche.net` (A, CNAME, MX, TXT), за да ги запазим коректно в новата DNS зона.
>
> При необходимост от потвърждение на самоличността или клиентския номер, моля да се свържете с нас на посочените контакти.
>
> Благодарим Ви предварително за съдействието!
>
> С уважение,  
> `[Име на директора]`  
> Директор на ДГ № 52 „Илинденче“ – София  
> Тел.: `[ПОПЪЛНЕТЕ]` · Имейл: `info-2206985@edu.mon.bg`

---

## Phase 3 — Launch Day Cutover Checklist

### 3.1 Pre-Cutover Prep (Zero Downtime)
- [ ] Upgrade Vercel account to **Vercel Pro** (per ADR-0001; disable any AI training opt-in in Team Settings).
- [ ] In Cloudflare, add `ilindenche.net` on the **Cloudflare Free** plan and import/copy all existing DNS records from SuperHosting first (keep old `A` record intact until nameservers propagate!).
- [ ] Wait for SuperHosting to apply the two Cloudflare nameservers and verify Cloudflare shows zone status **Active** (the old website keeps serving uninterrupted during propagation!).
- [ ] In TinaCloud → project → **Site URL(s)**, add `https://ilindenche.net` (keep `https://ilindenche.vercel.app` until the launch is confirmed). Without it staff cannot log in at `https://ilindenche.net/admin`.
- [ ] **Re-crawl the old site and map anything new (do this on cutover day, before switching DNS).** Staff keep adding pages and PDFs to the old site until the switch, and anything not in `src/lib/redirects.ts` will 404 or fall through to `/dokumenti` after launch.
  ```bash
  # 1. Every internal link in the old navigation and on each menu page
  curl -s https://ilindenche.net/ | grep -oE 'href="(https://ilindenche.net)?/[^"]*"' | sort -u
  #    Then fetch each menu page (/priem/, /dod/, /za-roditelite/sedmichno-menyu.html, /dokumenti/*.html, ...)
  #    and list its links the same way. Compare against src/lib/redirects.ts.
  # 2. The highest live /download-{id}/ (new PDFs get the next ids)
  for id in $(seq 180 220); do
    printf '%s %s\n' "$id" "$(curl -s -o /dev/null -I -w '%{http_code}' https://ilindenche.net/download-$id/)"
  done | grep ' 200$'
  ```
  - New section or page → add it to `POST_AUDIT_PAGE_REDIRECT_MAP` (bare, trailing-slash and `/:path+` forms, so each lands in one hop).
  - New Weekly Menu PDF (linked from `/za-roditelite/sedmichno-menyu.html`) → add its id to `CURRENT_MENU_DOWNLOAD_IDS` (lands on `/sedmichno-menyu`).
  - Any other new PDF → upload it to R2, add a `Документ` in TinaCMS and add the id to `TIER_2_DOWNLOAD_MAP`.
  - Extend `tests/redirects.test.ts`, run `pnpm test`, deploy, then switch DNS.

### 3.2 Attach R2 Custom Domain & Flip Traffic
Keep this order: photos and PDFs stay available throughout only if the temporary `*.r2.dev` address is switched off last.
- [ ] In Cloudflare R2 → `ilindenche-media` → **Settings → Custom Domains** → attach `media.ilindenche.net` (Cloudflare creates the DNS record automatically). Verify `curl -sI https://media.ilindenche.net/menus/2026-12-07-detska-gradina.pdf` returns `200`.
- [ ] In Vercel project settings → **Environment Variables**, update:
  ```env
  NEXT_PUBLIC_S3_CDN_URL=https://media.ilindenche.net
  ```
  and trigger a fresh production build (`pnpm tina:build && pnpm build`). This build also stops the image optimizer from reading the temporary address. Check that the photos on `/` and one PDF in `/dokumenti` now load from `media.ilindenche.net`.
- [ ] In Vercel project settings → **Domains**, add `ilindenche.net` (primary) and `www.ilindenche.net` (redirect to apex).
- [ ] In Cloudflare DNS, update the apex `A` record (`76.76.21.21` or Vercel's assigned IP) and `www` `CNAME` (`cname.vercel-dns.com`) with **Proxy status = DNS only (grey cloud)** so Vercel SSL certificates provision and renew cleanly.
- [ ] Once `https://ilindenche.net` answers with a valid certificate: in Vercel → **Domains**, edit `ilindenche.vercel.app` and set **Redirect to** `ilindenche.net` (permanent), so old links and search results end up on one address.
- [ ] Run the smoke test below, including a login and a photo upload from `https://ilindenche.net/admin`.
- [ ] Then, in the R2 bucket CORS policy, restrict `AllowedOrigins` to `["https://ilindenche.net", "https://www.ilindenche.net"]` (and `http://localhost:3000` if needed for dev), and remove `https://ilindenche.vercel.app` from TinaCloud's Site URL(s).
- [ ] **Last, a day or more later:** disable the temporary `*.r2.dev` Public Development URL in the R2 settings. First set `NEXT_PUBLIC_S3_CDN_URL=https://media.ilindenche.net` in every local `.env.local`, and search the live pages for `r2.dev` (`curl -s https://ilindenche.net/ | grep -c r2.dev` must print `0`; repeat for `/dokumenti`, `/sedmichno-menyu` and `/galeriya`).

### 3.3 Post-Cutover Smoke Test (First 15 Minutes)
Run against `https://ilindenche.net`:
```bash
curl -sI https://ilindenche.net/ | head -n 5
curl -sI https://www.ilindenche.net/ | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/za-roditelite/sedmicno%20menu.html | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/download-180/ | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/download-151/ | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/download-999/ | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/priem/ | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/priem/svobodni-mesta.html | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/dod/ | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/download-184/ | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/kontakti/?cf=1 | grep -iE 'HTTP/|location:'
curl -sI https://ilindenche.net/robots.txt | head -n 5
curl -sI https://ilindenche.net/sitemap.xml | head -n 5
curl -sI https://ilindenche.vercel.app/dokumenti | grep -iE 'HTTP/|location:'
```
- [ ] Confirm `/admin` loads, headmistress logs in, edits a test sentence, saves, and Vercel auto-redeploys.
- [ ] Confirm **0 cookies** in DevTools → Application → Cookies on `/` and `/kontakti`.

### 3.4 Post-Launch Seat Handoff (Stay on TinaCloud Free $0/mo)
- [ ] Once built and tested, headmistress (Owner, Seat 1) removes the developer from TinaCloud **Seat 2** and invites the **second teacher** as Seat 2. *(Developer keeps full GitHub & Vercel deploy access without a TinaCloud seat.)*

---

## Phase 4 — Google Search Console & 4-Week Monitoring

1. Open [Google Search Console](https://search.google.com/search-console) → **Add property** → **Domain property** (`ilindenche.net`) → verify via Cloudflare TXT record (takes ~60 seconds).
2. Go to **Indexing → Sitemaps** → submit `https://ilindenche.net/sitemap.xml`.
3. Use **URL Inspection** to request indexing on `/` and `/sedmichno-menyu`.
4. **Weekly for 4 weeks post-launch:**
   - Check **Indexing → Pages → Not found (404)** in Search Console and Vercel logs for any missed legacy URLs (especially unlinked `/download-{id}/` or old external bookmarks).
   - Add any legitimate missed URL to `src/lib/redirects.ts` as a permanent `301` and redeploy.
   - Verify old SuperHosting hosting can be safely cancelled only after confirming no legacy services remain on it (domain renewal remains active until `2028-06-20`).
