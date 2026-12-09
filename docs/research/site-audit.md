# Site Content, URL & Migration Effort Audit — `ilindenche.net`

- **Issue:** [HayGrouve/ilindenche#2](https://github.com/HayGrouve/ilindenche/issues/2)
- **Target:** `https://ilindenche.net/` (ДГ № 52 „Илинденче“, София)
- **Audit date:** 2026-12-09 (primary-source HTTP crawl against live origin; server header `Wed, 09 Dec 2026 14:34–14:36 GMT`)
- **Methodology:** Polite breadth-first crawl seeded from `/` and `sitemap.php` (41 URLs), following all internal links and pagination, plus `HEAD` (and targeted `GET`) probes of every discovered document and image asset.

---

## Executive Summary

The live `ilindenche.net` site on `add.bg` is **much smaller and newer than expected**. Asset `Last-Modified` timestamps (`logo.png`: 2 Apr 2025; initial batch of 6 `Събития` images: 2–3 Apr 2025) show the current site was launched in **April 2025**, with its earliest event dated **19.12.2024**.

| Metric | Count / Value | Notes |
| --- | ---: | --- |
| Crawled internal page URLs | **69** | 65 HTTP `200`, 3 HTTP `404`, 1 HTTP `403` |
| Unique content pages (excl. query variants & duplicate `/za-nas/ekip.html`) | **60** | Includes 9 empty/stub pages |
| **Събития** (`EventPost`) | **13** | 100% within last 24 months (Dec 2024 – Nov 2026) |
| **Албуми** (`GalleryAlbum`) | **2** | 1 populated (5 photos, all duplicates of an `EventPost`), 1 completely empty |
| **Проекти** (`Project`) | **3** (+ index) | `Силен старт`, `София спортува`, `БДП` (index duplicates `Силен старт` intro + extra photos) |
| **Категории документи** (`DocumentCategory`) | **5** (+ index) | `Обществен съвет` has text only (0 files) |
| **Документи** (`Document`) & downloadable files | **37** internal (+ 2 Google Drive) | 36 HTTP `200` (**40.47 MB**), 1 HTTP `404` (`/download-151/`) |
| **Седмично меню** (`WeeklyMenu`) PDFs | **9** (included in the 36 above) | 5 weeks (Jun–Jul & Dec 2026), split by **Звено** (**Ясла** / **Детска градина**) |
| Static internal images | **80** (+ favicon, CAPTCHA) | 100% HTTP `200` (**11.37 MB**); 8 duplicate-size pairs; **3 broken external Google Drive `<img>` tags** |
| **Total media footprint** | **51.84 MB** | **0.51%** of Cloudflare R2's 10 GB free tier |
| Broken internal links (site-wide + content) | **5** internal + **3** external `<img>` | 2 top-nav links (`403`, `404`), 2 footer links (`404`), 1 PDF link (`404`), 3 Google Drive `<img>` tags |

### Headline Recommendation

**Choose Full Historical Migration (with targeted deduplication and content cleanup)** rather than a "last 2 years only" cutoff:

1. **Zero scope savings from a 2-year cutoff:** All 13 `Събития`, both `Албуми`, all 3 `Проекти`, and all 9 `Седмично меню` PDFs are already within the last 24 months. Only 3 `Документи` (3.6 MB) predate Dec 2024 or are superseded, and keeping historical budgets/strategies supports municipal transparency.
2. **Negligible storage footprint:** All 36 documents + 80 static images total **51.84 MB** (**0.51%** of Cloudflare R2's 10 GB free tier).
3. **Low effort:** **~1.5–2 developer days** end-to-end (automated asset/content export + editorial cleanup of ~15 rich-text `Страници`, fixing known staff-side data defects, and configuring a ~70-rule static `301` redirect table).

---

## 1. Site Structure & Navigation Map

### 1.1 Top Navigation (`#top-menu` on `https://ilindenche.net/`)

Exact top-level items, dropdown labels, and raw `href` attributes observed in the live HTML (note: `Начало` uses `href="#"` on `/` and `href="/"` on subpages):

| Top-Level Label | Top `href` | Dropdown Label | Raw `href` | Live Status | Notes / Defects |
| --- | --- | --- | --- | :---: | --- |
| Начало | `#` / `/` | — | — | `200` | `#` on homepage, `/` on subpages |
| За нас | `#` | История | `/za-nas/istoriya.html` | `200` | |
| | | Кои сме ние | `/za-nas/koi-sme-nie.html` | `200` | |
| | | Мисия и визия | `/za-nas/misiya-i-viziya.html` | `200` | |
| | | Екип | `/za-nas/ekip.html` | `200` | Exact duplicate of `/ekip/` |
| | | Карта на сайта | `/za-nas/karta-na-sayta.html` | `200` | HTML sitemap (43 links) |
| | | Профил на купувача | `/za-nas/profil-na-kupuvacha.html` | `200` | Empty stub (title only) |
| | | Проекти архив | `/za-nas/proekti-arhiv.html` | `200` | Empty stub (title only) |
| Документи | `/dokumenti/` | Административни | `/dokumenti/administrativni.html` | `200` | |
| | | Бланки | `/dokumenti/blanki.html` | `200` | |
| | | Бюджет и отчети | `/dokumenti/byudzhet-i-otcheti.html` | `200` | |
| | | Обществен съвет | `/dokumenti/obshtestven-savet.html` | `200` | Text roster, 0 files |
| | | *Добълнителни* образователни дейности | `/dokumenti/dopalnitelni-obrazovatelni-deynosti.html` | `200` | Label typo (`Добълнителни` -> `Допълнителни`) |
| Проекти | `/proekti/` | ПРОЕКТ „СИЛЕН СТАРТ“ | `/proekti/proekt.html` | `200` | Overlaps with `/proekti/` index |
| | | ПРОЕКТ СОФИЯ СПОРТУВА | `/proekti/proekt-sofiya-sportuva.html` | `200` | |
| | | Проект БДП | `/proekti/proekt-bdp.html` | `200` | |
| | | *(empty)* | `#` | — | Stray empty `<li><a href="#"></a></li>` |
| Програма | `#` | Дневен режим | `/programa/dneven-rezhim.html` | `200` | Decorative image only, no schedule text (`sedmichna-programa.html` omitted from nav) |
| За родителите | `#` | Прием | `/za-roditelite/priem.html` | `200` | |
| | | Седмично меню | `/za-roditelite/sedmicno menu.html` | **`403`** | **Broken!** Space + typo; real page is `/za-roditelite/sedmichno-menyu.html` |
| | | Празничен календар | `/za-roditelite/praznicen-calendar.html` | **`404`** | **Broken!** Typo; real page is `/za-roditelite/praznichen-kalendar.html` |
| | | Допълнителни дейности | `/za-roditelite/dopalnitelni-deynosti.html` | `200` | 1-line stub pointing to nonexistent `"ДРУГИ"` category |
| | | Родителски срещи | `/za-roditelite/roditelski-sreshti.html` | `200` | |
| | | Документи при постъпване | `/za-roditelite/dokumenti-pri-postapvane.html` | `200` | |
| Събития | `/sabitiya/` | — | — | `200` | Paginated (`?page=1`, `?page=2`) |
| Галерия | `/gallery/` | — | — | `200` | 2 `Албуми` + 1 standalone photo |
| Контакти | `/kontakti/` | — | — | `200` | Two buildings + 2 contact form links (`?cf=1`, `?cf=2`) |

### 1.2 Footer Navigation (`.footer` on every page)

| Column | Label | Raw `href` | Live Status | Notes / Defects |
| --- | --- | --- | :---: | --- |
| За детската градина | История | `/za-nas/istoriya.html` | `200` | |
| | Материална база | `/za-nas/materialna-baza.html` | **`404`** | **Broken!** Page does not exist |
| | Мисия и визия | `/za-nas/misiya-i-viziya.html` | `200` | |
| За родителите | *Седмчно* меню | `/za-roditelite/sedmichno-menyu.html` | `200` | Working URL, label typo (`Седмчно`) |
| | Празничен календар | `/za-roditelite/praznichen-kalendar.html` | `200` | Working URL (differs from top nav!) |
| | *Почивин* дни и ваканции | `/za-roditelite/pochivni-dni-i-vakancii.html` | **`404`** | **Broken!** Label typo + page does not exist |
| Защита на личните данни | Общи условия в сайта | `/obshti-usloviya/` | `200` | |
| | Политика за лични данни | `/politika-za-lichni-danni/` | `200` | |
| | Карта на сайта | `/za-nas/karta-na-sayta.html` | `200` | |
| Бързи връзки | Събития | `/sabitiya/` | `200` | |
| | Галерия | `/gallery/` | `200` | |
| | Контакти | `/kontakti/` | `200` | |

### 1.3 Homepage Quick-Access Cards (`.acc_tbl_all`)

Three image cards linking (with `rel="nofollow"`) to:
- `Дневен режим` -> `https://ilindenche.net/programa/dneven-rezhim.html` (`images/18_1.png`)
- `Седмично меню` -> `https://ilindenche.net/za-roditelite/sedmichno-menyu.html` (`images/21_1.png`) — works, unlike top nav
- `Родителски срещи` -> `https://ilindenche.net/za-roditelite/roditelski-sreshti.html` (`images/25_1.png`)

---

## 2. Full URL & Content Inventory by Section

### 2.1 **Страници** (`StaticPage`) — Home, Institutional, Team, Schedule, Parents, Contacts & Legal

Total: **36** HTTP-200 URLs (plus **4** broken nav/footer URLs listed in §3.2).

#### Homepage & `За нас` (`/`, `/za-nas/`)

| URL | Status | Words | In `sitemap.php` | Content Summary / Audit Notes |
| --- | :---: | ---: | :---: | --- |
| `/` | `200` | 589 | No | Hero slider (1 slide `us-bg-1.jpg`), latest 12 `Събития` cards, 3 quick-access cards, 2 `Албуми` cards + 1 standalone photo (`g-6.jpg`) |
| `/za-nas/` | `200` | 7 | Yes | Empty section index (heading + single dot `.`) |
| `/za-nas/istoriya.html` | `200` | 199 | Yes | Institutional history ("от „Здравец“ до „Илинденче“") |
| `/za-nas/koi-sme-nie.html` | `200` | 563 | Yes | Kindergarten overview, educational profile |
| `/za-nas/misiya-i-viziya.html` | `200` | 263 | Yes | Mission, vision, strategic principles |
| `/za-nas/ekip.html` | `200` | 132 | No | **Exact duplicate** of `/ekip/` (different breadcrumbs only; both show 11 group links in left sidebar) |
| `/za-nas/karta-na-sayta.html` | `200` | 95 | Yes | HTML sitemap listing 43 URLs (`sitemap.php` + 2 legal pages); misses all `Събития` and `Албуми` |
| `/za-nas/profil-na-kupuvacha.html` | `200` | 7 | Yes | **Empty stub** (heading only, 0 procurement `Документи`) |
| `/za-nas/proekti-arhiv.html` | `200` | 6 | Yes | **Empty stub** (heading only, 0 archived `Проекти`) |

#### `Екип` & Classroom Groups (`/ekip/`)

The `/ekip/` section is listed in `sitemap.php` and `/za-nas/karta-na-sayta.html`, while top navigation links to `/za-nas/ekip.html`. Both render the same leadership/staff summary and the same 11 classroom-group subpages in `.l_menu` (each group page is ~19–22 words with 0 images and 0 documents, listing only the group title and assigned staff roles):

| URL | Status | Words | In `sitemap.php` | Notes |
| --- | :---: | ---: | :---: | --- |
| `/ekip/` | `200` | 132 | Yes | Staff overview (Director, 10 kindergarten groups / 20 teachers, music teacher, support specialists, non-pedagogical staff) |
| `/ekip/grupa-mecho-puh.html` | `200` | 22 | Yes | Група „Мечо Пух“ |
| `/ekip/grupa-slanchice.html` | `200` | 20 | Yes | Група „Слънчице“ |
| `/ekip/grupa-kalinka.html` | `200` | 20 | Yes | Група „Калинка“ |
| `/ekip/grupa-bonboncheta.html` | `200` | 21 | Yes | Група „Бонбончета“ |
| `/ekip/grupa-kambanka.html` | `200` | 21 | Yes | Група „Камбанка“ |
| `/ekip/grupa-delfin.html` | `200` | 19 | Yes | Група „Делфин“ |
| `/ekip/grupa-zdravec.html` | `200` | 20 | Yes | Група „Здравец“ |
| `/ekip/grupa-smehurani.html` | `200` | 19 | Yes | Група „Смехурани“ |
| `/ekip/grupa-cvete.html` | `200` | 20 | Yes | Група „Цвете“ |
| `/ekip/grupa-zvezdichka.html` | `200` | 19 | Yes | Група „Звездичка“ |
| `/ekip/grupa-pinokio.html` | `200` | 20 | Yes | Група „Пинокио“ |

*(Note: 11 group pages exist vs. "Десет градински групи" stated on `/ekip/` — likely 10 kindergarten groups + 1 nursery group; confirm active group roster with staff during migration.)*

#### `Програма` (`/programa/`)

| URL | Status | Words | In `sitemap.php` | Content Summary / Audit Notes |
| --- | :---: | ---: | :---: | --- |
| `/programa/` | `200` | 5 | Yes | **Empty stub** (heading only) |
| `/programa/dneven-rezhim.html` | `200` | 6 | Yes | **Content-empty**: contains only the 450×256 decorative thumbnail `images/18_1.png` (8.8 KB), no daily schedule text or table for either **Звено** |
| `/programa/sedmichna-programa.html` | `200` | 6 | Yes | **Empty stub** (heading only; omitted from top nav) |

#### `За родителите` (`/za-roditelite/`)

| URL | Status | Words | Docs | In `sitemap.php` | Content Summary / Audit Notes |
| --- | :---: | ---: | ---: | :---: | --- |
| `/za-roditelite/` | `200` | 6 | 0 | Yes | **Empty stub** (heading only) |
| `/za-roditelite/priem.html` | `200` | 1,241 | 3 int + 2 ext | Yes | Admissions guide; contains 2 `/uploads/*.pdf` links, 2 external Google Drive PDFs, and **1 broken `/download-151/` (`404`)** |
| `/za-roditelite/sedmichno-menyu.html` | `200` | 40 | 9 | Yes | **Седмично меню** (`WeeklyMenu`) index — detailed in §2.6 |
| `/za-roditelite/praznichen-kalendar.html` | `200` | 99 | 1 | Yes | **Misfiled content**: not a holiday calendar — holds a May 2025 invitation to a parent workshop („Агресията и/или толерантност“), 1 image, and `download-17` (`.pptx`) |
| `/za-roditelite/dopalnitelni-deynosti.html` | `200` | 13 | 0 | Yes | 1-line stub: `ДОД 2026г в раздел "ДОКУМЕНТИ" - "ДРУГИ"` (stale category name; actual category is `Допълнителни образователни дейности`) |
| `/za-roditelite/roditelski-sreshti.html` | `200` | 198 | 0 | Yes | Parent meetings schedule (dated `03.06.2026` / `17.06.2026`) + decorative image `images/25_1.png` |
| `/za-roditelite/dokumenti-pri-postapvane.html` | `200` | 931 | 0 | Yes | Detailed medical documents & exams checklist for enrollment, split by **Ясла** and **Детска градина** |

#### Contacts & Legal (`/kontakti/`, `/obshti-usloviya/`, `/politika-za-lichni-danni/`)

| URL | Status | Words | In `sitemap.php` | Content Summary / Audit Notes |
| --- | :---: | ---: | :---: | --- |
| `/kontakti/` | `200` | 154 | Yes | Public contact details, visiting hours, working hours (07:00–19:00), and 2 Google Maps `<iframe>` embeds for Сграда 1 (ж.к. Света Троица, ул. „Пловдив“ № 25) and Сграда 2 (ул. „Кукуш“). *(Note: address number for Сграда 2 appears inconsistently across the site as „Кукуш“ №1 vs. №15 — confirm with staff.)* Email is JS-obfuscated (`[javascript protected email address]`). |
| `/kontakti/?cf=1` | `200` | 20 | No | Contact form for Building 1 with legacy PHP image CAPTCHA (`antispamimg.php`) |
| `/kontakti/?cf=2` | `200` | 20 | No | Contact form for Building 2 with legacy PHP image CAPTCHA (`antispamimg.php`) |
| `/obshti-usloviya/` | `200` | 1,937 | No | Terms of Use (generic `add.bg` template referencing `www.ilindenche.net`) |
| `/politika-za-lichni-danni/` | `200` | 1,754 | No | GDPR Privacy Policy (links to `http://www.cpdp.bg/`) |

---

### 2.2 **Документи** (`Document`) & **Категории документи** (`DocumentCategory`)

#### Document Category Pages (`/dokumenti/`)

| URL | Status | **Категория документи** | Working Docs | Total Size | Notes |
| --- | :---: | --- | ---: | ---: | --- |
| `/dokumenti/` | `200` | Index (root) | 2 | 2.33 MB | Holds older Strategy (2023–2028) & Rules (2024–2025), superseded by `/dokumenti/administrativni.html` |
| `/dokumenti/administrativni.html` | `200` | Административни | 3 | 1.04 MB | **Defect:** `download-168` and `download-170` serve identical PDF content! |
| `/dokumenti/blanki.html` | `200` | Бланки | 2 | 0.18 MB | Absence request forms (nursery/1st group vs. II–IV group) |
| `/dokumenti/byudzhet-i-otcheti.html` | `200` | Бюджет и отчети | 10 | 16.17 MB | Quarterly budget reports (2024 Q1–Q4, 2025 Q1–Q3, 2026 Q2–Q3) + 2023/2024 budget. Missing: 2025 Q4, 2026 Q1, 2025/2026 budgets. |
| `/dokumenti/dopalnitelni-obrazovatelni-deynosti.html` | `200` | Допълнителни образователни дейности | 6 | 17.45 MB | ДОД competition notices, orders, protocols (`download-166` is 15.27 MB scanned PDF) |
| `/dokumenti/obshtestven-savet.html` | `200` | Обществен съвет | 0 | 0 MB | Text-only composition of the Public Council for 2026/2027 (74 words; no protocols/acts attached) |

#### Complete Inventory of All 37 Internal Download Links (+ 2 External Google Drive Docs)

All `/download-{id}/` endpoints return `Content-Disposition: inline; filename="..."` with raw UTF-8 Cyrillic filenames (non-RFC-5987 encoded).

| URL | Status | Source Page | Link Label | Filename (`Content-Disposition` / path) | MIME | Size | Audit Notes |
| --- | :---: | --- | --- | --- | --- | ---: | --- |
| `/download-4/` | `200` | `/dokumenti/` | СТРАТЕГИЯ за развитие 2023-2028г. | `СТРАТЕГИЯ-2023-2028.pdf` | `application/pdf` | 1.45 MB | Superseded by 2026–2029 |
| `/download-5/` | `200` | `/dokumenti/` | Правилник за дейността | `52 ДГ правилник за дейността 2024-2025.docx 1.pdf` | `application/pdf` | 0.88 MB | Superseded by 2026–2027 |
| `/download-168/` | `200` | `/dokumenti/administrativni.html` | Стратегия за развитие на ДГ № 52 "Илинденче" 2026.2029 г. | `Стратегия-за-развитие-на-ДГ-52-Илинденче 2026-2029.pdf` | `application/pdf` | 0.24 MB | **Duplicate PDF content** with `download-170` (identical 7 pp / 13 streams!) |
| `/download-169/` | `200` | `/dokumenti/administrativni.html` | Правилник за дейността на ДГ № 52 "Илинденче" 2026-2027 г. | `Правилник-за-дейността-на-ДГ-№52-Илинденче 2026-2027.pdf` | `application/pdf` | 0.56 MB | |
| `/download-170/` | `200` | `/dokumenti/administrativni.html` | Етичен кодекс на ДГ № 52 "Илинденче" 2026-2027 г. | `Етичен-кодекс-на-ДГ-Илинденче 2026-2027.pdf` | `application/pdf` | 0.24 MB | **Duplicate PDF content** with `download-168` (verify with staff which doc is missing) |
| `/download-178/` | `200` | `/dokumenti/blanki.html` | Заявление_отсъствие_семейни_причини_II-IV_група .pdf | `Заявление_отсъствие_семейни_причини_II-IV_група .pdf` | `application/pdf` | 0.09 MB | |
| `/download-179/` | `200` | `/dokumenti/blanki.html` | Заявление_отсъствие_семейни_причини_яслена_1_група.pdf | `Заявление_отсъствие_семейни_причини_яслена_1_група.pdf` | `application/pdf` | 0.09 MB | |
| `/download-7/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Бюджет 2024г | `БЮДЖЕТ_52-ДГ2023.pdf` | `application/pdf` | 1.12 MB | Filename says `2023`, label says `2024` |
| `/download-8/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Отчет 1-во тримесечие 2024 | `Oтчет МАРТ.pdf` | `application/pdf` | 1.13 MB | Latin `O` in filename |
| `/download-9/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Отчет 2-ро тримесечие 2024 | `OТЧЕТ м.6.pdf` | `application/pdf` | 1.76 MB | |
| `/download-10/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Отчет 3-то тримесечие 2024 | `Oтчет м.9.pdf` | `application/pdf` | 1.84 MB | |
| `/download-11/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Отчет 4-то тримесечие 2024 | `ОТЧЕТ 52РА декември .pdf` | `application/pdf` | 2.72 MB | |
| `/download-48/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Отчет 1-во тримесечие 2025 | `Отчет 1-во тримесечие 2025.pdf` | `application/pdf` | 1.41 MB | |
| `/download-58/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Отчет 2-ро тримесечие 2025 | `Отчет 2-ро тримесечие 2025.pdf` | `application/pdf` | 1.63 MB | |
| `/download-98/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Отчет 3-то тримесечие 2025 | `Отчет 3-то тримесечие 2025.pdf` | `application/pdf` | 1.96 MB | |
| `/download-162/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Отчет 2-ро тримесечие 2026 | `Отчет м.6.pdf` | `application/pdf` | 1.18 MB | |
| `/download-171/` | `200` | `/dokumenti/byudzhet-i-otcheti.html` | Отчет 3-то тримесечие 2026 | `отчет 3-то тримесечие 2026.pdf` | `application/pdf` | 1.42 MB | |
| `/download-67/` | `200` | `/dokumenti/dopalnitelni-obrazovatelni-deynosti.html` | Резултати от конкурс ДОД Фолкнетика | `Заповед ДОД.pdf` | `application/pdf` | 0.31 MB | 2025 ДОД cycle |
| `/download-163/` | `200` | `/dokumenti/dopalnitelni-obrazovatelni-deynosti.html` | Придружително писмо | `Придружително писмо ДОД.pdf` | `application/pdf` | 0.44 MB | 2026 ДОД cycle |
| `/download-164/` | `200` | `/dokumenti/dopalnitelni-obrazovatelni-deynosti.html` | Обява ДОД Английски език | `2026-09-28-ДОД-52.ДГ- англ. език.pdf` | `application/pdf` | 0.51 MB | |
| `/download-165/` | `200` | `/dokumenti/dopalnitelni-obrazovatelni-deynosti.html` | Обява ДОД Приложни изкуства | `2026-09-28-ДОД-52.ДГ- приложни изкуства.pdf` | `application/pdf` | 0.51 MB | |
| `/download-166/` | `200` | `/dokumenti/dopalnitelni-obrazovatelni-deynosti.html` | Протокол с вх№ 31/12.10.2026г. резултати от конкурс ДОД "Приложни изкуства" и "Английски език" | `ДОД Протокол №1.pdf` | `application/pdf` | **15.27 MB** | Largest file on site (38% of all doc bytes) |
| `/download-167/` | `200` | `/dokumenti/dopalnitelni-obrazovatelni-deynosti.html` | Заповед от 12.10.2026г | `заповед ДОД.pdf` | `application/pdf` | 0.46 MB | |
| `/download-57/` | `200` | `/sabitiya/o.html` | ОБЯВА ДОД ДГ 52 .pdf | `ОБЯВА ДОД ДГ 52 .pdf` | `application/pdf` | 0.55 MB | Linked from `EventPost` `/sabitiya/o.html` |
| `/download-17/` | `200` | `/za-roditelite/praznichen-kalendar.html` | Агресията и.pptx | `Агресията и.pptx` | `application/vnd.openxmlformats-...presentation` | 0.37 MB | Only non-PDF document on site |
| `/download-151/` | **`404`** | `/za-roditelite/priem.html` | тук | *(none)* | `text/html` | 0 B | **Broken!** Intended for „Споразумение…“, which works via `/uploads/` below |
| `/uploads/Модел за работа със семействата...pdf` | `200` | `/za-roditelite/priem.html` | Модел за работа със семействата и правила за адаптация… | `Модел за работа със семействата и правила за адаптация на децата в периода на преход от семейната среда към условията на детска градина.pdf` | `application/pdf` | 0.31 MB | Direct `/uploads/` Cyrillic path with spaces; LM `06 Sep 2026` |
| `/uploads/Споразумение за възпитание...pdf` | `200` | `/za-roditelite/priem.html` | Споразумение за възпитание, социализиране, обучение и отглеждане на дете | `Споразумение за възпитание, социализиране, обучение и отглеждане на дете ДГ № 52 ИЛИНДЕНЧЕ(3)(1).pdf` | `application/pdf` | 0.26 MB | Direct `/uploads/` Cyrillic path with spaces & `(3)(1)`; LM `06 Sep 2026` |
| `/download-154/` – `/download-160/`, `/download-180/`, `/download-181/` | `200` (×9) | `/za-roditelite/sedmichno-menyu.html` | *(9 `Седмично меню` links — see §2.6)* | *(9 PDFs)* | `application/pdf` | 1.75 MB | Detailed in §2.6 |

**External document links on `/za-roditelite/priem.html` (both HTTP `200`):**
- `https://drive.google.com/file/d/1l1wDp0DAXPrvZOC1H24bDie-2wRMJJmx/view?usp=sharing` — „Необходими документи и изследвания за прием в ясла“
- `https://drive.google.com/file/d/1MdnT7JJx9qjCAxY1mw78gOk2YE3mESMB/view?usp=sharing` — „Необходими документи и изследвания за прием в първа възрастова група“
*(Recommendation: re-host both on R2 during migration to remove dependency on personal/external Google Drive permissions.)*

---

### 2.3 **Проекти** (`Project`)

Total: **4** URLs (index + 3 project pages).

| URL | Status | Title / **Проект** | Words | Internal Imgs | External Imgs | Notes |
| --- | :---: | --- | ---: | ---: | ---: | --- |
| `/proekti/` | `200` | „СИЛЕН СТАРТ“ *(used as index)* | 411 | 11 | **3 broken** | Repeats `/proekti/proekt.html` intro + adds Oct 2025 Viber photos (`uploads/viber_изображение_...`), `images/16_1..3.jpg`, and **3 broken Google Drive `/view` `<img>` tags** |
| `/proekti/proekt.html` | `200` | ПРОЕКТ „СИЛЕН СТАРТ“ | 108 | 1 (`52_1.jpg`) | 0 | Generic slug `proekt.html`; subset of `/proekti/` text — consolidate during migration |
| `/proekti/proekt-sofiya-sportuva.html` | `200` | ПРОЕКТ СОФИЯ СПОРТУВА | 295 | 5 (`53_1..5.jpg`) | 0 | Covers 2024/2025 & second year; `53_1.jpg` duplicates `16_2.jpg` |
| `/proekti/proekt-bdp.html` | `200` | Проект БДП | 145 | 4 (`uploads/3,7,8,9.jpg`) | 0 | Event on 19.11.2025 (НП БДП „Играем и се учим – безопасността е наш приоритет“) |

---

### 2.4 **Събития** (`EventPost`)

Index: `/sabitiya/` (9 per page; pagination uses `?page=1` and `?page=2`; `?page=3` returns `200` with an empty grid).
**Total `Събития`: 13** (none of the 13 appear in `sitemap.php` or `karta-na-sayta.html`).

Because `add.bg` does **not** render a publication date in the HTML of `Събития`, dates below combine explicit dates in the text/slug with HTTP `Last-Modified` timestamps on each event's uploaded images (primary evidence).

#### Count by Year

| Year | Count | Share | Notes |
| --- | ---: | ---: | --- |
| **2024** | **1** | 7.7% | 19.12.2024 event (uploaded during Apr 2025 site launch) |
| **2025** | **7** | 53.8% | 5 from Apr 2025 launch batch (Mar–Apr 2025), 1 Aug 2025, 1 Nov 2025 |
| **2026** | **5** | 38.5% | Apr, May, Jun, Oct/Nov, Nov 2026 |
| **Total** | **13** | **100%** | **100% within the last 24 months** |

#### Full `Събития` Listing (in `/sabitiya/` display order)

| # | URL | Title (`<h1>`) | Event / Upload Date | Year | Words | Photos | Docs | Audit Notes |
| -: | --- | --- | --- | :---: | ---: | ---: | ---: | --- |
| 1 | `/sabitiya/oktomvri-mesec-na-tikvata-simvol-na-plodorodieto-i-svetlinata.html` | Творческа работилница в група „Делфин“ – „Месец на тиквата…“ | 21 Oct 2026 (img LM 03 Nov 2026) | 2026 | 115 | 5 (+`60_0.jpg` cover dup) | 0 | Slug differs from `<h1>` |
| 2 | `/sabitiya/chestvane-na-1-vi-noemvri-den-na-narodnite-buditelite-praznik-na-duhovnostta-znanieto-i-rodolyuyubieto-v-dg-52-ilindenche.html` | Честване на 1-ви Ноември – Ден на Народните будителите… | 02 Nov 2026 (img LM 03 Nov 2026) | 2026 | 221 | 6 (+`62_0.JPG` cover) | 0 | 124-char slug with typos (`buditelite`, `rodolyuyubieto`) |
| 3 | `/sabitiya/01-06-2026g-parvi-yuni-den-na-deteto.html` | 1 Юни – Ден на детето | 01 Jun 2026 | 2026 | 106 | 0 | 0 | Text-only announcement |
| 4 | `/sabitiya/24-05-2026g-denya-na-svetite-bratya-kiril-i-metodiy-praznik-na-balgarskata-azbuka-prosveta-i-kultura.html` | Специален гост – Петя Дикова | 24 May 2026 | 2026 | 171 | 0 | 0 | `<title>` vs `<h1>` differ completely |
| 5 | `/sabitiya/den-na-otvorenite-vrati.html` | Ден на отворените врати | 29–30 Apr 2026 | 2026 | 345 | 0 | 0 | Mentions Сграда 2 as `ул. „Кукуш“ №1` |
| 6 | `/sabitiya/zlatna-esen-v-nashata-gradina.html` | Златна Есен в нашата градина | Nov 2025 (img LM 13 Nov 2025) | 2025 | 99 | 5 | 0 | Inline `/uploads/туршия*.jpg` Cyrillic filenames with spaces (not PhotoSwipe) |
| 7 | `/sabitiya/o.html` | Обява ДОД „Фолкнетика“ | Aug 2025 (`48_0.png` LM 19 Aug 2025) | 2025 | 11 | 0 (1 on home) | 1 (`download-57`) | 1-letter slug `/sabitiya/o.html`! Cover `48_0.png` (1.08 MB) shown only on `/` |
| 8 | `/sabitiya/uchihme-igrahme-i-se-zabavlyavahme.html` | Учихме, играхме и се забавлявахме! | Spring 2025 (img LM 02 Apr 2025) | 2025 | 29 | 6 | 0 | 5 of 6 photos duplicated in `/gallery/decata-ot-chetvarta-grupa-zdravec.html` |
| 9 | `/sabitiya/22-mart-den-na-vodata.html` | 22 март ден на водата! | 22 Mar 2025 (img LM 02 Apr 2025) | 2025 | 25 | 5 | 0 | |
| 10 | `/sabitiya/s-grizha-za-po-malkite.html` | С грижа за по-малките | Spring 2025 (img LM 03 Apr 2025) | 2025 | 39 | 3 | 0 | |
| 11 | `/sabitiya/decata-po-sveta.html` | Децата по света | Spring 2025 (img LM 02 Apr 2025) | 2025 | 77 | 5 | 0 | |
| 12 | `/sabitiya/gosti-ot-chetvarta-grupa.html` | Гости от четвърта група | Spring 2025 (img LM 02 Apr 2025) | 2025 | 25 | 5 | 0 | |
| 13 | `/sabitiya/pozdrav-kam-rayon-ilinden.html` | Поздрав към район Илинден | 19 Dec 2024 (img LM 02 Apr 2025) | 2024 | 30 | 3 | 0 | Oldest event on site |

---

### 2.5 **Галерия** (`Gallery`) & **Албуми** (`GalleryAlbum`)

Total: **3** URLs (`/gallery/` + 2 albums; album pages are missing from `sitemap.php`).

| URL | Status | Album Title | Photos | Photo Dates (`Last-Modified`) | Notes |
| --- | :---: | --- | ---: | --- | --- |
| `/gallery/` | `200` | Галерия (index) | 1 standalone (`g-6.jpg`, 165 KB) + 2 album covers | `g-6.jpg`: 23 Apr 2025 | Lists the 2 albums below; standalone photo titled `НАЧАЛО` |
| `/gallery/decata-ot-chetvarta-grupa-zdravec.html` | `200` | Децата от четвърта група „Здравец“ | **5** (`g-1.jpg`–`g-5.jpg`, 0.51 MB) | 04 Apr 2025 | **100% duplicate** of `EventPost` `/sabitiya/uchihme-igrahme-i-se-zabavlyavahme.html` (same text + exact byte-size match for all 5 photos vs. `29_1..6.jpg`) |
| `/gallery/proekt-sofiya-sportuva.html` | `200` | ПРОЕКТ СОФИЯ СПОРТУВА (`<title>`: „Спортуваме по всяко време и на всяко място“) | **0** | Cover `a-2.jpg`: 28 Oct 2025 | **Completely empty album** (no `<h1>`, no text, no photos — only empty PhotoSwipe shell). Cover `a-2.jpg` duplicates `16_1.jpg`. Actual photos live on `/proekti/proekt-sofiya-sportuva.html`. |

---

### 2.6 **Седмично меню** (`WeeklyMenu`)

- **Working URL:** `https://ilindenche.net/za-roditelite/sedmichno-menyu.html` (linked from footer, homepage quick-card, sidebar, and `sitemap.php`)
- **Broken top-nav URL:** `https://ilindenche.net/za-roditelite/sedmicno menu.html` (returns **HTTP `403 Forbidden`** because of the space/typo — parents clicking the primary top navigation get an Apache 403 error!)
- **Current publishing model:** Flat list of `application/pdf` attachments under `Прикачени документи`, uploaded manually to `/download-{id}/` without structured week metadata, age-unit filtering, or archive pagination. Staff appear to prune older menus periodically (gaps exist between `03.07.26` and `07.12.26`).
- **Naming & **Звено** (`AgeUnit`) convention:** Each week normally has **two PDFs** — one for **Детска градина** (`kindergarten`, unlabeled) and one for **Ясла** (`nursery`, suffixed `ЯСЛА`). Naming is inconsistent (mixed case, missing/extra spaces, stray `.pdf` in display text, `(1)` browser-download suffixes):

| Download URL | Display Label | Server Filename | Week | **Звено** (`AgeUnit`) | Size |
| --- | --- | --- | --- | --- | ---: |
| `/download-181/` | `Меню 07 - 11.12.26 ЯСЛА` | `МЕНЮ 07-11.12.26 ЯСЛА.pdf` | 07–11 Dec 2026 | **Ясла** (`nursery`) | 184 KB |
| `/download-180/` | `МЕНЮ 07-11.12.26.pdf` | `МЕНЮ 07-11.12.26.pdf` | 07–11 Dec 2026 | **Детска градина** (`kindergarten`) | 183 KB |
| `/download-160/` | `Меню 29.06 - 03.07.26` | `меню 29.06-03.07.26.pdf` | 29 Jun – 03 Jul 2026 | **Детска градина** *(no Ясла file)* | 334 KB |
| `/download-159/` | `Меню 22- 26.06.26 ЯСЛА` | `МЕНЮ 22-26.06 ЯСЛА.pdf` | 22–26 Jun 2026 | **Ясла** | 174 KB |
| `/download-158/` | `Меню 22- 26.06.26` | `МЕНЮ 22-26.06.pdf` | 22–26 Jun 2026 | **Детска градина** | 172 KB |
| `/download-157/` | `Меню 15- 19.06.26 ЯСЛА` | `МЕНЮ 15.06-19.06(1) ЯСЛА.pdf` | 15–19 Jun 2026 | **Ясла** | 186 KB |
| `/download-156/` | `Меню 15- 19.06.26` | `МЕНЮ 15.06-19.06.pdf` | 15–19 Jun 2026 | **Детска градина** | 185 KB |
| `/download-155/` | `Меню 08- 12.06.26 ЯСЛА` | `МЕНЮ-08.06-12.06(1) ЯСЛА.pdf` | 08–12 Jun 2026 | **Ясла** | 187 KB |
| `/download-154/` | `Меню 08- 12.06.26` | `МЕНЮ-08.06-12.06(1).pdf` | 08–12 Jun 2026 | **Детска градина** | 186 KB |

---

## 3. Media Footprint, Link Health & Platform/SEO Audit

### 3.1 Exact Media Footprint (Measured via HTTP `HEAD` / `Content-Length`)

| Asset Group | Files | Exact Bytes | Size (MB) | Notes |
| --- | ---: | ---: | ---: | --- |
| Working internal **Документи** (35 PDF + 1 PPTX) | 36 | 42,439,392 | **40.47 MB** | Single file `download-166` (`ДОД Протокол №1.pdf`) is 15.27 MB (38% of total) |
| Static internal images — content (`/images/*`, `/uploads/*`) | 78 | 11,418,006 | **10.89 MB** | Includes 8 duplicate-byte-size pairs (~1.1 MB deduplicatable) |
| Static internal images — template chrome (`logo.png`, `us-bg-1.jpg`) | 2 | 505,803 | **0.48 MB** | Plus `images/new_fav.ico` (1,555 B) |
| **Total internal media** | **116** | **54,363,201** | **51.84 MB** | **0.51% of Cloudflare R2's 10 GB free tier** |

*(Note: 2 additional PDFs are hosted externally on Google Drive from `/za-roditelite/priem.html`; even after re-hosting them on R2, total storage remains well under 60 MB.)*

### 3.2 Broken Links, Broken Images & Content-Integrity Bugs

#### Hard-Broken Internal URLs (5)

| Broken URL | HTTP | Linked From | Root Cause & Recommended Fix |
| --- | :---: | --- | --- |
| `/za-roditelite/sedmicno menu.html` (`%20`) | **`403`** | Top nav (`За родителите -> Седмично меню`) on all 65 pages | Space + typo in menu config; `301` redirect to new `WeeklyMenu` route |
| `/za-roditelite/praznicen-calendar.html` | **`404`** | Top nav (`За родителите -> Празничен календар`) on all 65 pages | Typo (`praznicen-calendar` vs `praznichen-kalendar`); `301` redirect |
| `/za-nas/materialna-baza.html` | **`404`** | Footer (`За детската градина -> Материална база`) on all 65 pages | Page never created; remove link or `301` to `/za-nas/koi-sme-nie.html` |
| `/za-roditelite/pochivni-dni-i-vakancii.html` | **`404`** | Footer (`За родителите -> Почивин дни и ваканции`) on all 65 pages | Page never created (+ typo); remove link or `301` to parent info page |
| `/download-151/` | **`404`** | `/za-roditelite/priem.html` (anchor `тук` for „Споразумение…“) | Deleted attachment; working copy exists at `/uploads/Споразумение...pdf`; `301` redirect to migrated file |

#### Broken External Images (3)

On `https://ilindenche.net/proekti/`, three `<img src="...">` elements point to Google Drive HTML viewer URLs instead of image files — including **three comma-separated Google Drive URLs pasted into a single `src` attribute**:
1. `https://drive.google.com/file/d/1P4GWd1D2QcmiR1W_RIMTf7D1bGCYb_Ch/view?usp=sharing` (repeated twice)
2. `https://drive.google.com/file/d/1KYDj1q1sqxI1mMHGEZTWmRWQR_LS5nv0/view?usp=drive_link, https://drive.google.com/file/d/15X1bULqblREJQBw4h_1xC6l_WJQewAMb/view?usp=drive_link, https://drive.google.com/file/d/1P4GWd1D2QcmiR1W_RIMTf7D1bGCYb_Ch/view?usp=drive_link`

*(Action: ask staff for the original photos or clean up the broken `<img>` tags on `/proekti/`.)*

#### Duplicate, Odd & Misnamed URLs / Assets

- **Spaces & Cyrillic in URLs:**
  - `/za-roditelite/sedmicno menu.html` (space in nav link -> `403`)
  - 2 `/uploads/*.pdf` files with long Cyrillic names, spaces, commas, and `(3)(1)` suffixes
  - 18 `/uploads/*` images with Cyrillic names (`туршия2025.jpg`, `туршия 8.jpg`, `Агресията и.jpg`, `viber_изображение_2025-10-...jpg`), a cache-buster query string (`?1761225285692`), and triple-nested `/uploads/thumbs/thumbs/thumbs/` directory
- **Duplicate pages:** `/ekip/` and `/za-nas/ekip.html` serve identical content; `/proekti/` and `/proekti/proekt.html` overlap on „Силен старт“.
- **Duplicate document bug (`download-168` vs `download-170`):** `Стратегия за развитие 2026-2029` and `Етичен кодекс 2026-2027` are both 249,118 bytes with **13/13 identical PDF streams** (exported from MS Word 2016 two minutes apart on `2026-10-29`). Staff must provide the missing document during migration.
- **Duplicate images (8 pairs):** `g-1..g-5.jpg` == `29_1..4,6.jpg` (5 gallery photos duplicate an `EventPost`); `a-2.jpg` == `16_1.jpg`; `53_1.jpg` == `16_2.jpg`; `60_0.jpg` == `60_3.jpg`.
- **Mislabeled / odd slugs:** `/sabitiya/o.html` (1-letter slug for ДОД notice), `/download-7/` (`Бюджет 2024г` serves `БЮДЖЕТ_52-ДГ2023.pdf`), `/za-roditelite/praznichen-kalendar.html` (holds a May 2025 anti-aggression training invite).
- **Query-string URLs:** `/sabitiya/?page=1`, `/sabitiya/?page=2`, `/kontakti/?cf=1`, `/kontakti/?cf=2`.
- **Empty / stub pages (9):** `/za-nas/`, `/za-nas/profil-na-kupuvacha.html`, `/za-nas/proekti-arhiv.html`, `/programa/`, `/programa/dneven-rezhim.html` (thumbnail only), `/programa/sedmichna-programa.html`, `/za-roditelite/`, `/za-roditelite/dopalnitelni-deynosti.html` (1-line broken pointer), `/gallery/proekt-sofiya-sportuva.html` (0 photos).

### 3.3 SEO, `robots.txt`, `sitemap.xml` & `add.bg` CMS Quirks

| Area | Primary-Source Observation | Impact / Migration Action |
| --- | --- | --- |
| **`robots.txt`** | `User-agent: *` / `Disallow: /jscripts/` / `Sitemap: sitemap.xml` | Relative `Sitemap:` violates the Sitemaps spec; replace with absolute `https://ilindenche.net/sitemap.xml`. |
| **`sitemap.xml` & `sitemap.php`** | `sitemap.xml` is a `<sitemapindex>` with relative `<loc>sitemap.php</loc>` (invalid). `sitemap.php` lists only **41** URLs — omits `/`, all 13 `Събития`, both `Албуми`, `/obshti-usloviya/`, `/politika-za-lichni-danni/`, and `/za-nas/ekip.html`. | Generate a complete, spec-compliant dynamic XML sitemap covering all canonical routes. |
| **Canonical & `og:url`** | **0 / 65** pages have `<link rel="canonical">`. **65 / 65** pages output a broken double-slash `og:url` (`https://ilindenche.net//...`). | Add clean canonical tags and proper `og:url` on every route. |
| **`<title>` pattern** | **65 / 65** pages have `<title>` following `{Page Title} - ДГ 52 Илинденче - София`. | Preserve Bulgarian naming pattern; trim overly long event titles. |
| **`<meta name="Description">`** | Present on **45 / 65** pages (mostly templated `"{Section} - Детска градина 52 Илинденче в град София"`). **Missing on 20 / 65 pages** (11 of 13 `Събития`, all 3 `Галерия` pages, 3 `Контакти` pages, 3 `Проекти` subpages). | Auto-generate descriptions from page/event excerpts. |
| **Structured Data (`itemtype`)** | `schema.org/LocalBusiness` misapplied to 40 pages (including documents/menus); `schema.org/NewsArticle` on 16 `/sabitiya/` pages; `None` on 9 pages. | Replace with clean JSON-LD (`Preschool` / `EducationalOrganization` on homepage/contacts; `Article`/`Event` on `Събития`). |
| **Protocol / `www` Redirects** | `https://www.ilindenche.net/` -> `301` -> **`http://ilindenche.net/`** (HTTP downgrade!) -> `301` -> `https://ilindenche.net/`. | Configure single-hop `301` from `www` and `http` directly to `https://ilindenche.net` on Vercel. |
| **HTTP Caching & Sessions** | Every HTML response sends `Cache-Control: no-store, no-cache`, `Expires: Thu, 19 Nov 1981`, and a new `Set-Cookie: sesid=...` PHP session cookie. | Eliminated completely on static/ISR Next.js/TanStack Start deployment. |
| **Legacy Frontend & HTML Defects** | Duplicate `id="tbl"`, `id="trw"`, `id="tdc"` pseudo-tables; jQuery + Bootstrap 3 + PhotoSwipe; deprecated unused Facebook SDK v2.10; `javascript.php` mobile menu click handler calls `e.preventDefault()` without declaring `e` (runtime `ReferenceError` on mobile!); inline pasted Word/Comic Sans/Times New Roman styles; duplicate `target="_blank"` attributes. | Clean semantic HTML + responsive mobile navigation; strip inline styles during migration. |

---

## 4. Effort & Value Grading: Full Historical Migration vs. Last 2 Years Only

### 4.1 Side-by-Side Comparison

| Dimension | Option A: Full Historical Migration (with cleanup) | Option B: Last 2 Years Only (+ evergreen & legal docs) | Delta (A vs. B) |
| --- | --- | --- | --- |
| **Страници** (`StaticPage`) | ~26–28 non-empty evergreen/group/legal pages (consolidating `/ekip/` dup & dropping/filling 9 empty stubs) | Identical | **0 pages** |
| **Събития** (`EventPost`) | **13** (Dec 2024 – Nov 2026) | **13** (all 13 are within last 24 months) | **0 posts** |
| **Албуми** (`GalleryAlbum`) | **1** populated (deduplicated or linked to event) + 1 empty to fix/drop | Identical | **0 albums** |
| **Проекти** (`Project`) | **3** active (`Силен старт`, `София спортува`, `БДП`) | Identical | **0 projects** |
| **Документи** (`Document`) | **36** working internal (+ 2 Google Drive to re-host) = **38** | **33** working internal (+ 2 Google Drive) = **35** (drops `download-4` 2023–28 Strategy, `download-5` 2024–25 Rules, `download-7` 2023/24 Budget) | **3 PDFs** (3.45 MB) |
| **Седмично меню** (`WeeklyMenu`) | **9** PDFs (Jun–Dec 2026) | **9** PDFs (all within 6 months) | **0 menus** |
| **Media storage (R2 10 GB free tier)** | **51.84 MB** (**0.51%** of free tier; ~50.7 MB deduplicated) | **~48.4 MB** (**0.48%** of free tier) | **~3.45 MB (0.03%)** |
| **Migration effort** | **~1.5–2 dev days** (~12–16 hrs): scripted download & import (3–4 h), HTML-to-clean-content cleanup of ~15 rich pages (4–5 h), redirect map & verification (2–3 h), staff content resolution (duplicate PDF, empty stubs, broken Drive images) (2–4 h) | **~1.5–2 dev days** (saves < 30 min from skipping 3 PDFs) | **< 30 min** |
| **SEO & Redirects** | 100% URL continuity via static `301` rules for all 65 live URLs, 4 broken nav/footer URLs, and 36 `/download-*` + `/uploads/*` URLs; preserves any bookmarks/external citations | Same ~65 page redirects still required; dropping 3 `/download-*` files creates `410`/`404` for anyone with bookmarked older regulations/budgets | **Option A strictly better** |
| **Municipal compliance / transparency** | Retains full published budget & administrative document history (2023/2024–2026) in an archive section | Risks removing historical financial/administrative records inspectors or parents expect to see | **Option A strictly better** |

### 4.2 Verdict & Migration Plan

- **Grade:** **Option A (Full Historical Migration with Cleanup) — Strongly Recommended (High Value, Very Low Effort).**
- **Key Pre-Migration Actions for Kindergarten Staff (Blockers / Content Gaps):**
  1. **Resolve duplicate PDF (`download-168` vs `download-170`):** Confirm whether the uploaded 7-page PDF is the Strategy or the Ethics Code, and supply the missing document.
  2. **Supply missing content for empty/broken pages:** Daily schedule (`Дневен режим`, split by **Звено**), `Седмична програма`, `Профил на купувача` (or confirm if not required), `Празничен календар`, and the 3 broken Google Drive photos on `/proekti/`.
  3. **Verify factual discrepancies:** Confirm Сграда 2 street number (`ул. „Кукуш“ №1` vs. `№15`), confirm active group count/roster (`10` vs. `11` pages under `/ekip/`), and clarify `download-7` (`Бюджет 2024г` vs. `2023` filename) plus any missing 2025 Q4 / 2026 Q1 budget reports.
  4. **Compress `download-166` (`ДОД Протокол №1.pdf`, 15.27 MB)** optionally (still trivial for R2 storage, though heavy for parents on mobile data).

---

## Appendix: Complete Legacy URL & Redirect Inventory

Structured reference for implementing Next.js / TanStack Start / Vercel `301` redirect rules (all 69 crawled internal page URLs + key document routes).

| Legacy Path (Exact) | Live Status | Content Type | Suggested Action / Target |
| --- | :---: | --- | --- |
| `/` | `200` | Home | Serve directly (`/`) |
| `/za-nas/` | `200` | `StaticPage` (stub) | `301` -> `/za-nas/koi-sme-nie` (or new `/za-nas` hub) |
| `/za-nas/istoriya.html` | `200` | `StaticPage` | `301` -> `/za-nas/istoriya` |
| `/za-nas/koi-sme-nie.html` | `200` | `StaticPage` | `301` -> `/za-nas/koi-sme-nie` |
| `/za-nas/misiya-i-viziya.html` | `200` | `StaticPage` | `301` -> `/za-nas/misiya-i-viziya` |
| `/za-nas/ekip.html` | `200` | `StaticPage` (dup of `/ekip/`) | `301` -> `/ekip` (consolidate duplicate) |
| `/za-nas/karta-na-sayta.html` | `200` | `StaticPage` | `301` -> `/karta-na-sayta` (or keep) |
| `/za-nas/profil-na-kupuvacha.html` | `200` | `DocumentCategory` (empty) | `301` -> `/dokumenti/profil-na-kupuvacha` |
| `/za-nas/proekti-arhiv.html` | `200` | `Project` (empty stub) | `301` -> `/proekti` |
| `/za-nas/materialna-baza.html` | **`404`** | Broken footer link | `301` -> `/za-nas/koi-sme-nie` (or new page if authored) |
| `/ekip/` | `200` | `StaticPage` | `301` -> `/ekip` |
| `/ekip/grupa-bonboncheta.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-bonboncheta` (or `/ekip/grupa-bonboncheta`) |
| `/ekip/grupa-cvete.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-cvete` (or subpage) |
| `/ekip/grupa-delfin.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-delfin` (or subpage) |
| `/ekip/grupa-kalinka.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-kalinka` (or subpage) |
| `/ekip/grupa-kambanka.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-kambanka` (or subpage) |
| `/ekip/grupa-mecho-puh.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-mecho-puh` (or subpage) |
| `/ekip/grupa-pinokio.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-pinokio` (or subpage) |
| `/ekip/grupa-slanchice.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-slanchice` (or subpage) |
| `/ekip/grupa-smehurani.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-smehurani` (or subpage) |
| `/ekip/grupa-zdravec.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-zdravec` (or subpage) |
| `/ekip/grupa-zvezdichka.html` | `200` | `StaticPage` (group) | `301` -> `/ekip#grupa-zvezdichka` (or subpage) |
| `/dokumenti/` | `200` | `DocumentCategory` index | `301` -> `/dokumenti` |
| `/dokumenti/administrativni.html` | `200` | `DocumentCategory` | `301` -> `/dokumenti/administrativni` |
| `/dokumenti/blanki.html` | `200` | `DocumentCategory` | `301` -> `/dokumenti/blanki` |
| `/dokumenti/byudzhet-i-otcheti.html` | `200` | `DocumentCategory` | `301` -> `/dokumenti/byudzhet-i-otcheti` |
| `/dokumenti/dopalnitelni-obrazovatelni-deynosti.html` | `200` | `DocumentCategory` | `301` -> `/dokumenti/dopalnitelni-obrazovatelni-deynosti` |
| `/dokumenti/obshtestven-savet.html` | `200` | `DocumentCategory` | `301` -> `/dokumenti/obshtestven-savet` |
| `/proekti/` | `200` | `Project` index | `301` -> `/proekti` |
| `/proekti/proekt.html` | `200` | `Project` (`Силен старт`) | `301` -> `/proekti/silen-start` |
| `/proekti/proekt-sofiya-sportuva.html` | `200` | `Project` (`София спортува`) | `301` -> `/proekti/sofiya-sportuva` |
| `/proekti/proekt-bdp.html` | `200` | `Project` (`БДП`) | `301` -> `/proekti/bdp` |
| `/programa/` | `200` | `StaticPage` (stub) | `301` -> `/programa/dneven-rezhim` |
| `/programa/dneven-rezhim.html` | `200` | `StaticPage` | `301` -> `/programa/dneven-rezhim` |
| `/programa/sedmichna-programa.html` | `200` | `StaticPage` (stub) | `301` -> `/programa/sedmichna-programa` (or `/programa/dneven-rezhim`) |
| `/za-roditelite/` | `200` | `StaticPage` (stub) | `301` -> `/za-roditelite/priem` (or new hub) |
| `/za-roditelite/priem.html` | `200` | `StaticPage` | `301` -> `/za-roditelite/priem` |
| `/za-roditelite/sedmichno-menyu.html` | `200` | `WeeklyMenu` | `301` -> `/sedmichno-menyu` (or `/za-roditelite/sedmichno-menyu`) |
| `/za-roditelite/sedmicno%20menu.html` | **`403`** | Broken top-nav link | `301` -> `/sedmichno-menyu` (catch both encoded & literal space) |
| `/za-roditelite/praznichen-kalendar.html` | `200` | `StaticPage` | `301` -> `/za-roditelite/praznichen-kalendar` |
| `/za-roditelite/praznicen-calendar.html` | **`404`** | Broken top-nav link | `301` -> `/za-roditelite/praznichen-kalendar` |
| `/za-roditelite/dopalnitelni-deynosti.html` | `200` | `StaticPage` (stub) | `301` -> `/dokumenti/dopalnitelni-obrazovatelni-deynosti` |
| `/za-roditelite/roditelski-sreshti.html` | `200` | `StaticPage` | `301` -> `/za-roditelite/roditelski-sreshti` |
| `/za-roditelite/dokumenti-pri-postapvane.html` | `200` | `StaticPage` | `301` -> `/za-roditelite/dokumenti-pri-postapvane` |
| `/za-roditelite/pochivni-dni-i-vakancii.html` | **`404`** | Broken footer link | `301` -> `/za-roditelite/praznichen-kalendar` |
| `/sabitiya/` | `200` | `EventPost` index | `301` -> `/sabitiya` (also handle `?page=1`, `?page=2`) |
| `/sabitiya/oktomvri-mesec-na-tikvata-simvol-na-plodorodieto-i-svetlinata.html` | `200` | `EventPost` (2026) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/chestvane-na-1-vi-noemvri-den-na-narodnite-buditelite-praznik-na-duhovnostta-znanieto-i-rodolyuyubieto-v-dg-52-ilindenche.html` | `200` | `EventPost` (2026) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/01-06-2026g-parvi-yuni-den-na-deteto.html` | `200` | `EventPost` (2026) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/24-05-2026g-denya-na-svetite-bratya-kiril-i-metodiy-praznik-na-balgarskata-azbuka-prosveta-i-kultura.html` | `200` | `EventPost` (2026) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/den-na-otvorenite-vrati.html` | `200` | `EventPost` (2026) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/zlatna-esen-v-nashata-gradina.html` | `200` | `EventPost` (2025) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/o.html` | `200` | `EventPost` (2025) | `301` -> `/sabitiya/{new-slug}` (or `/dokumenti/dopalnitelni-obrazovatelni-deynosti`) |
| `/sabitiya/uchihme-igrahme-i-se-zabavlyavahme.html` | `200` | `EventPost` (2025) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/22-mart-den-na-vodata.html` | `200` | `EventPost` (2025) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/s-grizha-za-po-malkite.html` | `200` | `EventPost` (2025) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/decata-po-sveta.html` | `200` | `EventPost` (2025) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/gosti-ot-chetvarta-grupa.html` | `200` | `EventPost` (2025) | `301` -> `/sabitiya/{new-slug}` |
| `/sabitiya/pozdrav-kam-rayon-ilinden.html` | `200` | `EventPost` (2024) | `301` -> `/sabitiya/{new-slug}` |
| `/gallery/` | `200` | `Gallery` index | `301` -> `/galeriya` (or keep `/gallery`) |
| `/gallery/decata-ot-chetvarta-grupa-zdravec.html` | `200` | `GalleryAlbum` | `301` -> `/galeriya/{new-slug}` (or linked `EventPost`) |
| `/gallery/proekt-sofiya-sportuva.html` | `200` | `GalleryAlbum` (empty) | `301` -> `/proekti/sofiya-sportuva` |
| `/kontakti/` (`?cf=1`, `?cf=2`) | `200` | `StaticPage` | `301` -> `/kontakti` |
| `/obshti-usloviya/` | `200` | `StaticPage` (legal) | `301` -> `/obshti-usloviya` |
| `/politika-za-lichni-danni/` | `200` | `StaticPage` (legal) | `301` -> `/politika-za-lichni-danni` |
| `/download-{id}/` (34 working IDs + `/download-151/`) | `200` / `404` | `Document` / `WeeklyMenu` | `301` -> new R2 / app document URLs (map `/download-151/` to the working „Споразумение…“ PDF) |
| `/uploads/{Модел…}.pdf`, `/uploads/{Споразумение…}.pdf` | `200` | `Document` | `301` -> new R2 / app document URLs |
