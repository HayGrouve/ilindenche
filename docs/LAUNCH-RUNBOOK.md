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
5. Copy `.env.example` to `.env.local` and fill in `S3_BUCKET`, `S3_REGION=auto`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and set:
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

### 1.2 TinaCloud Free Onboarding (Mandatory Seat Order — ADR-0001) — set up 2026-12-21
TinaCloud Free allows **2 users maximum** and has no self-service Owner transfer, so the order matters. Steps 1–5 were done with the headmistress on 2026-12-21.
1. **Headmistress (Seat 1 — Owner):** registers a TinaCloud account (not with GitHub) using the kindergarten's official email `info-2206985@edu.mon.bg`, and verifies it from that mailbox.
   - **Full Name:** the kindergarten's name (ДГ № 52 „Илинденче“), not her own: the account belongs to the institution and passes to whoever runs the mailbox next.
   - **Git authoring:** **Act as bot**, with **co-authoring on**. TinaCloud's bot makes the commits, so no GitHub account is needed, and each commit names ДГ 52 as co-author. The official email is already public on the site, so the co-author line in this public repo reveals nothing new.
2. **Headmistress invites Developer (Seat 2 — Admin):** from her organization → **Users**, she invites you as Admin. Accept it and switch to her organization with the dropdown at the top left.
3. **Create the project in her organization:** install the `Tina.io` GitHub App on `HayGrouve/ilindenche` and connect the `main` branch. The project is `ilindenche`.
   - **Site URL(s)** (origin only): `http://localhost:3000`, `https://ilindenche.vercel.app` and `https://ilindenche.net` are all set. From any other address the login fails with "Invalid Site URL".
   - **Skip the dashboard checklist's `tinacms init` step.** The schema already exists, and `tina/tina-lock.json`, which TinaCloud indexes, is committed. `pnpm tina:dev` regenerates it: commit it with every schema change.
4. **Add every editor to the project's Collaborators tab** (Admin or Editor). Being in the organization is not enough: TinaCloud only lets someone edit content when they are a collaborator on the project, even an org Admin. This applies to the second teacher in step 3.4 too.
5. **Credentials:** copy the Client ID from the project overview and a **Content (read-only)** token from the **Tokens** tab into `NEXT_PUBLIC_TINA_CLIENT_ID` and `TINA_TOKEN`, in Vercel and in `.env.local`.
   - Set for **Production** only so far. Add both to **Preview** too, or `/admin` will not work on preview deploys.
   - **Leave the Vercel build command alone.** `vercel.json` runs `pnpm tina:build` whenever both variables are set and skips it otherwise (then `/admin` returns 404). `NEXT_PUBLIC_*` values are compiled in, so redeploy after changing either.
   - Checked 2026-12-21: the production build ran `tina:build` and passed TinaCloud's indexing check, `/admin` loads, and a save from `/admin` became a commit on `main` that Vercel deployed within about 3 minutes.
   - TinaCMS saves JSON without a final newline, so its first save of a file also shows that line in the diff. It is harmless.
   - **Still to check:** a save from the headmistress's own login. The test commits so far came from the developer's account. Her commit should show the TinaCloud bot as author and ДГ 52 as co-author, and Vercel must build it.
6. **Check that a failed save is noticed.** The site is not rebuilt when a saved value breaks the build, and Vercel's failure email goes to the author of the change, which for a CMS save may be the TinaCloud app. Before staff start using the editor, make one save fail on purpose and confirm that the developer is told:
   - In Vercel, temporarily change `TINA_TOKEN` (Production) to a wrong value: the next build will fail, and the live site stays as it is. Keep the real value at hand in the TinaCloud dashboard.
   - In `/admin`, save a small harmless change, so that the failed deploy comes from a CMS save.
   - The developer must get an email or a notification within a few minutes. If not, turn on deployment failure notifications for the developer in Vercel and repeat.
   - Put the real `TINA_TOKEN` back, redeploy, and confirm that the change appears on the site.
   - Fill in the help contact at the end of [`docs/CMS-GUIDE-BG.md`](./CMS-GUIDE-BG.md).

### 1.3 Preview Deploy & Staff Review
- Deploy to Vercel's default `*.vercel.app` URL.
- Share the staging URL with the headmistress and second teacher to review every page, verify `/sedmichno-menyu` (including the „Поставете от Word“ paste helper & print sheet), and walk through the staff checklist ([`docs/STAFF-CHECKLIST-BG.md`](./STAFF-CHECKLIST-BG.md)).

---

## Phase 2 — Domain Transfer to Vercel (DNS on Cloudflare)

SuperHosting holds the registration today. It moves to the developer's Vercel team, and the developer manages the DNS on Cloudflare, so SuperHosting can no longer change anything. Only the old site's hosting stays with them until launch.

- **Registration → Vercel**, in the developer's team, with auto-renew on.
- **DNS → Cloudflare Free**, in the same account as the `ilindenche-media` R2 bucket. The R2 custom domain `media.ilindenche.net` only works when `ilindenche.net` is a full Cloudflare zone in that account; Cloudflare's partial (CNAME) setup is for Business plans only. A domain registered with Vercel can use other nameservers.
- **The registered owner stays ДГ № 52 „Илинденче“.** The kindergarten keeps legal ownership of its own address, and keeping the same owner details avoids ICANN's 60-day transfer lock, which any change of owner name, organization or email triggers.
- **SEO is not affected.** Google looks at the domain and its pages, not at who registers them. The address stays the same, and its records are copied as they are.

**The domain on 2026-12-21** (public registry record): registrar Tucows (SuperHosting resells Tucows domains), registered 2016-06-20, expires 2028-06-20, status `active` with no transfer lock, no DNSSEC. The owner is hidden. `vercel domains price ilindenche.net` quotes **$13.50** for the transfer, which adds a year (new expiry 2029-06-20).

### 2.1 Current DNS records
Read from public DNS on 2026-12-21. Only common names could be checked: SuperHosting's export is the complete list.

| Type | Name | Value | Purpose |
|---|---|---|---|
| A | `@` | `185.123.191.75` | Old site (SuperHosting) |
| CNAME | `www`, `mail`, `ftp` | `ilindenche.net` | Old site and hosting |
| A | `webmail`, `cpanel`, `whm`, `webdisk`, `cpcalendars`, `cpcontacts`, `autodiscover`, `autoconfig` | `185.123.191.75` | Old hosting control panel |
| MX | `@` | `1 smtp.google.com` | Mail for `@ilindenche.net` goes to Google Workspace |
| TXT | `@` | `v=spf1 include:_spf.google.com ~all` | Lets Google send mail for the domain |
| TXT | `@` | `google-site-verification=9gGlN7cYk-v5bObv253PIPLBmtwHa8rBnd8KQCZXEVA` | Someone's Google verification (Search Console or Workspace) |
| TXT | `default._domainkey` | `v=DKIM1; k=rsa; p=…` (long key) | The hosting's mail signing key |

- **The Google mail records:** nobody is known to use an `@ilindenche.net` address (staff use `@edu.mon.bg`), but nobody knows who set them up either. Copy them as they are; removing them later is easy, while a bounced message is not.
- **The `google-site-verification` record:** probably an old Search Console account whose owner nobody knows. Keep it. It does not block us: Phase 4 verifies our own Domain property, and Google allows several owners.

### 2.2 Before sending the email
- [ ] Her full name and a phone number SuperHosting can call to confirm it is her. Her SuperHosting client number, if she has it, goes under the signature.
- [ ] A working payment card on the Vercel team.
- [ ] **Do not add the Cloudflare zone yet.** On the Free plan, a zone that is not activated within 28 days is deleted. Add it when the transfer code arrives (2.4).

### 2.3 The email
From `info-2206985@edu.mon.bg` to SuperHosting support, sent by the headmistress. She writes as herself for the kindergarten.

> **Относно:** Трансфер на домейна ilindenche.net
>
> Здравейте,
>
> Пиша Ви от ДГ № 52 „Илинденче“ – София, тъй като имаме нов сайт на друго място и искаме да преместим регистрацията на домейна ilindenche.net при друг регистратор, а след това сами да управляваме DNS записите.
>
> Ще Ви помоля за следното:
>
> 1. Да отключите домейна за трансфер (ако е заключен) и да изпратите кода за трансфер (EPP) на info-2206985@edu.mon.bg.
> 2. Да потвърдите кой е вписан като собственик (регистрант) на домейна – име или организация и имейл за контакт. Не искаме да променяме собственика, просто трябва да знаем.
> 3. Да ни изпратите списък или експорт на всички текущи DNS записи за ilindenche.net.
> 4. Да запазите хостинга и DNS зоната за ilindenche.net активни, докато не Ви уведомим – сегашният сайт остава при Вас до пускането на новия.
> 5. Да ни кажете какво знаете за следните записи в DNS зоната, за които нямаме информация:
>    - MX запис към Google (smtp.google.com) и SPF запис за Google – кой и кога е настроил поща към Google за домейна и използва ли се?
>    - TXT запис google-site-verification – кой го е добавил (например за Google Search Console) и към кой профил е свързан?
>
>    Ако са добавени от Вас или от външен изпълнител, моля да ни дадете контакт, на който да се обърнем.
>
> Ако е нужно да потвърдите самоличността ми, можете да ми се обадите на телефона по-долу.
>
> С уважение,  
> `[Име и фамилия]`  
> Директор на ДГ № 52 „Илинденче“ – София  
> Тел.: `[телефон]` · Имейл: info-2206985@edu.mon.bg

Why each request matters:
- **2 (the owner):** if the domain is in someone else's name, such as an old developer's, that person legally owns it and can block the transfer. The registrar may also send its transfer approval request to the owner's email, and we copy the same owner details into Vercel to avoid the 60-day lock.
- **4 (keep hosting and DNS):** some hosts delete their copy of the DNS zone once a domain leaves. The old site needs it until the nameservers move to Cloudflare (2.5).

### 2.4 When the transfer code and the export arrive
- [ ] **Check the owner.** If it is anyone other than the kindergarten, stop and sort that out with SuperHosting first.
- [ ] **Add the zone in Cloudflare:** **Onboard a domain** → `ilindenche.net` → **Free** plan → let it quick-scan the records.
- [ ] **Check the records** against SuperHosting's export and the table in 2.1, and add anything missing. Set every A and CNAME record to **DNS only (grey cloud)** so the old site behaves exactly as now. Copy MX, SPF, the Google verification and DKIM exactly. Add nothing for Vercel or R2 yet.
- [ ] **Write down the two nameservers** Cloudflare assigns. The zone stays **Pending** until 2.5; that is expected.
- [ ] **Start the transfer:** `vercel domains transfer-in ilindenche.net` and enter the code. For the owner, give exactly the details SuperHosting confirmed (name, organization, email). Vercel requires a first and last name: if the owner is only the organization, use the headmistress as the contact person. If the confirmed details are out of date (an old email, for example), correct them in Vercel after the transfer, not before: a change of owner details starts a 60-day transfer lock, which no longer matters once the domain is at Vercel.
- [ ] **Wait.** The transfer can take up to about 5 days, and SuperHosting's DNS keeps serving the domain meanwhile. The registrar may email the owner to approve it, so she should watch the official mailbox.

### 2.5 The day the transfer completes (same hour if possible)
- [ ] In Vercel → **Domains** → `ilindenche.net` → **Nameservers**, enter the two Cloudflare nameservers. It is not known whether Vercel keeps SuperHosting's nameservers or switches to its own when the transfer completes, so check either way.
- [ ] In Cloudflare → zone **Overview** → **Check nameservers**. The zone goes **Active** within minutes to a few hours.
- [ ] Check: the nameservers are Cloudflare's, the old site still loads, and MX still points to Google.
- [ ] `vercel domains auto-renew ilindenche.net on`.
- [ ] Tell SuperHosting they may delete their DNS zone. **Keep the hosting** until launch.

---

## Phase 3 — Launch Day Cutover Checklist

### 3.1 Pre-Cutover Prep (Zero Downtime)
- [ ] In Vercel → **Team Settings**, check that any AI training opt-in is off (ADR-0001).
- [ ] Phase 2 is done: `ilindenche.net` is registered with Vercel, its Cloudflare zone is **Active**, and the zone still points to the old site.
- [ ] TinaCloud → project → **Site URL(s)** still lists `https://ilindenche.net` (added 2026-12-21) and `https://ilindenche.vercel.app` (keep it until the launch is confirmed). Without the first, staff cannot log in at `https://ilindenche.net/admin`.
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
  and redeploy production (`vercel.json` runs `tina:build` and then `build`). This build also stops the image optimizer from reading the temporary address. Check that the photos on `/` and one PDF in `/dokumenti` now load from `media.ilindenche.net`.
- [ ] In Vercel project settings → **Domains**, add `ilindenche.net` (primary) and `www.ilindenche.net` (redirect to apex).
- [ ] In Cloudflare DNS, replace the apex `A` record and the `www` `CNAME` with the values `vercel domains inspect ilindenche.net` shows, with **Proxy status = DNS only (grey cloud)** so Vercel SSL certificates provision and renew cleanly. Leave the MX and TXT records as they are.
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
- [ ] Add the second teacher to the project's **Collaborators** tab as well (step 1.2.4), then have them log in and save once.

---

## Phase 4 — Google Search Console & 4-Week Monitoring

1. Open [Google Search Console](https://search.google.com/search-console) → **Add property** → **Domain property** (`ilindenche.net`) → verify via Cloudflare TXT record (takes ~60 seconds). Keep the existing `google-site-verification` record (2.1): it belongs to an unknown earlier owner, and Google allows several.
2. Go to **Indexing → Sitemaps** → submit `https://ilindenche.net/sitemap.xml`.
3. Use **URL Inspection** to request indexing on `/` and `/sedmichno-menyu`.
4. **Weekly for 4 weeks post-launch:**
   - Check **Indexing → Pages → Not found (404)** in Search Console and Vercel logs for any missed legacy URLs (especially unlinked `/download-{id}/` or old external bookmarks).
   - Add any legitimate missed URL to `src/lib/redirects.ts` as a permanent `301` and redeploy.
   - Verify old SuperHosting hosting can be safely cancelled only after confirming no legacy services remain on it. The domain itself is with Vercel by then (auto-renew on, expiry 2029-06-20 after the transfer).
5. **After the old hosting is cancelled:** delete its records from Cloudflare (`cpanel`, `whm`, `webmail`, `webdisk`, `cpcalendars`, `cpcontacts`, `autodiscover`, `autoconfig`, `mail`, `ftp`, `default._domainkey`). Keep the Google MX and SPF records until it is confirmed that nobody uses `@ilindenche.net` mail.
