# Demo prep — meeting with the headmistress (December 2026)

Goal of the meeting: show the new site and the TinaCMS dashboard, answer her questions using [`CMS-GUIDE-BG.md`](./CMS-GUIDE-BG.md), and **register the official TinaCloud account together** (her = Seat 1 Owner, developer = Seat 2 Admin; see [ADR-0001](./adr/0001-vercel-pro-tina-r2-stack.md)).

## Status (as of 2026-12-15, TinaCloud and launch answers updated 2026-12-21)

**Done**
- Site is live on Vercel production at `https://ilindenche.vercel.app`, matching `main` (PR #55, deployed 2026-12-15). Old `ilindenche.net` is untouched.
- Content: 13 events, 32 documents, 11 groups, 15 static pages, 3 projects, 5 weekly menus. There are no albums: the one album duplicated an event and was merged into it, and Галерия is now built from event and project photos.
- **Pre-production review done (#54, PR #55).** What changed and what to show is in [What's new since the review](#whats-new-since-the-review-pr-55).
- Media served from the R2 staging bucket (`*.r2.dev`).
- CMS schema, Bulgarian labels and guardrails for non-technical staff are in place (PR #24).

**Not done / gaps**
| # | Gap | Impact | Next step |
|---|---|---|---|
| 1 | ~~TinaCloud not set up~~ | — | **Done 2026-12-21** with the headmistress: see [TinaCloud setup](#tinacloud-setup-in-the-meeting-the-seat-1--seat-2-step) and runbook 1.2. Credentials are in Vercel Production and `.env.local`, not yet in Preview |
| 2 | ~~`/admin` returns 404 on Vercel~~ | — | **Fixed 2026-12-21**: with both credentials set, `vercel.json` runs `tina:build` (no build command change needed). `https://ilindenche.vercel.app/admin` loads, and a save from it was committed to `main` and deployed |
| 3 | S3/R2 env vars are set for **Production only**, not Preview | Uploads won't work on preview deploys | Add to Preview if you test CMS on previews |
| 4 | ~~Vercel plan~~ | — | Not tracked here: the developer handles Vercel Pro (question 17) |
| 5 | ~~Our menu was one week behind~~ | — | **Fixed 2026-12-15**: the 14.12 – 18.12.2026 menu was copied from ilindenche.net (PDFs `/download-184/` Детска градина and `/download-183/` Ясла) through the same parser as the CMS paste field, and both PDFs are on R2. The meals match; the Ясла bread note leaves Wednesday out, as the original does. For a live demo, enter **next** week's menu in the meeting from the **Word file** (a PDF loses the table): it appears under „Следваща седмица“. The old site's link „Меню 07 - 11.12.26 ЯСЛА“ (`/download-182/`) actually opens the 14–18.12 kindergarten menu, so mention it |
| 6 | DPO (ДЛЗД) in Settings is a placeholder, and the placeholder text shows publicly on `/kontakti` and `/politika-za-lichni-danni` | Legal page incomplete | Question 9 below |
| 7 | Issue #12 (staff content confirmations) still open | Blocks launch, not the demo | Walk through it in the meeting |
| 8 | Local media uploads returned **401** (missing `TINA_LOCAL_DEV`) | Image/PDF uploads failed in the demo | **Fixed** (#28/#29: `tina:dev` sets `TINA_LOCAL_DEV=true` and loads `.env.local`). Tested 2026-12-14: upload, resize to 1600px WebP, EXIF/GPS strip, Insert, and Delete all work against R2 |
| 9 | Uploads made during staging stored the **`https://pub-….r2.dev/…` URL** in content | Photos/PDFs added before launch would break once `*.r2.dev` is disabled at cutover | **Fixed in #29**: image/PDF fields and `beforeSubmit` store `https://media.ilindenche.net/…`; the site also tolerates stored `r2.dev` URLs. Real uploads are safe to save |
| 10 | New pages and fields from #55 are built but empty until staff supply the content (#35, #36, #43, #44, #45, #46) | Sections stay hidden; nothing broken shows | Collect in the meeting: see [Content to collect](#content-to-collect-for-the-new-pages) |

## Demo-day checklist
- [ ] `pnpm tina:dev` → open `http://localhost:3000/admin`, click **Към редактора** (Tina's „Enter Edit Mode“). The editor is in Bulgarian and opens on the start screen „Начало“; demo from its task buttons (Ново меню, Ново събитие, Променете съобщението…), as the guide does.
- [ ] Uploads are verified working (2026-12-14). If you demo an upload with a throwaway file, delete it from **Снимки и файлове** (the media manager) afterwards.
- [ ] Have next week's Word menu file ready to paste (the parser expects 5 rows × 6 columns; the header row is skipped automatically).
- [ ] Remember: in local mode **Save writes files on your disk only** — nothing reaches the live site until you commit and push. Say so when you demo, and afterwards either commit the real changes on a branch or `git restore content/` to discard them.
- [ ] Ask her to bring **access to the official mailbox** `info-2206985@edu.mon.bg` (TinaCloud sends a verification email).
- [ ] Print or open `docs/CMS-GUIDE-BG.md` and fill in your contact details in section 12. The guide is updated for #55: the menu can be published as soon as the kitchen sends it, and sections 8 and 9 cover the new banner and settings fields.
- [ ] Optional live demo: add the Christmas closure in **Настройки на сайта → Неработни дни и ваканции** and show it appear on the home page and `/za-roditelite/praznichen-kalendar` (needs the real dates from her).

## What's new since the review (PR #55)

Worth showing on the live site:
- **Седмично меню:** the week is chosen by today's date (Sofia time). Next week's menu can be saved early: it waits and shows by itself on Monday at 00:00, and the editor says so. A day can be marked closed („Неучебен ден…“). Ясла group pages open the Ясла menu.
- **New parent pages:** „Отсъствия и болест“ (`/za-roditelite/otsastviya`) and „Допълнителни дейности“ (`/za-roditelite/dopalnitelni-deynosti`). Both are in the „За родителите“ menu and footer.
- **Прием:** a „Свободни места“ block at the top, which the home „Прием“ tile links to.
- **Документи:** multi-word search (e.g. „заявление отсъствие“). Обществен съвет no longer links to itself. Профил на купувача links to the kindergarten's own ЦАИС ЕОП page.
- **Галерия:** shows photos from every event and project. Events have previous/next links and a link to their project, and upcoming events are listed separately.
- **Контакти on a phone:** two „Обадете се“ buttons at the top.
- **Извънредно съобщение:** can be marked „Информация“ instead of „Извънредно“, can end on a date, and stays hidden for the tab after a parent closes it.
- **Old-site links:** `/priem/`, `/dod/` and the free-places page redirect, and unknown pages show a Bulgarian 404. Shared links show a photo in Viber and Facebook.

New optional fields in the CMS (they render nothing while empty):

| Where in the CMS | Field | Used for |
|---|---|---|
| Настройки на сайта | Свободни места в kg.sofia.bg | Direct button in the „Свободни места“ block |
| Настройки на сайта | Електронен дневник | Link in the menu and footer (pre-filled from the old site) |
| Настройки на сайта | Специалисти и администрация | Section on `/ekip`; a „Медицинска сестра“ also appears on the absences page |
| Настройки на сайта | Неработни дни и ваканции | Table on the holiday calendar plus a home-page line |
| Извънредно съобщение | Вид на съобщението, Показване до | Prefix and end date |
| Седмично меню → ден | Неучебен ден / затворено | Replaces that day's meals |
| Събитие | Начален час, Сграда, Това е родителска среща, Свързани проекти | Upcoming events, the parent-meetings page, project pages |

## Content to collect for the new pages

These overlap with questions 12 and 14; use them to make the answers specific.
- [ ] **#35** Open `https://kg.sofia.bg/#/kindergarten/59` with her and confirm it is ДГ 52 (kg.sofia.bg blocks automated checks). If it is, paste it into „Свободни места в kg.sofia.bg“.
- [ ] **#36** Absences: whom parents notify, how and by what time; what applies after 30+ days; whether to publish a medical-staff contact.
- [ ] **#43** ДОД: age, days and hours, building, provider, price and contact for each activity.
- [ ] **#44** Specialists and admin staff she agrees to publish (name, role, building, consultation hours).
- [ ] **#45** Is OneBook (`kids.onebook.bg`) still the e-diary? If not, clear the field.
- [ ] **#46** 2026/27 non-working days, Christmas closure first, and the duty kindergarten if there is one.
- [ ] Ask her to confirm the three April 2025 road-safety events belong to the БДП project (linked by inference in #55).

## TinaCloud setup in the meeting (the Seat 1 / Seat 2 step)
Done on 2026-12-21. The full steps, and what is still open, are in [`LAUNCH-RUNBOOK.md`](./LAUNCH-RUNBOOK.md) 1.2.
1. ✅ She registered at TinaCloud with the official kindergarten email, not with GitHub, under the kindergarten's name, and chose **Act as bot** with co-authoring on.
2. ✅ She invited you as **Admin** (Seat 2) from the organization's **Users**.
3. ✅ You created the project `ilindenche` in her organization and connected `HayGrouve/ilindenche` (`main`). Site URLs: `http://localhost:3000`, `https://ilindenche.vercel.app`, `https://ilindenche.net`. The dashboard's `tinacms init` step is not needed.
4. Add her (and yourself) to the project's **Collaborators** tab: organization membership alone can't edit content.
5. ✅ `NEXT_PUBLIC_TINA_CLIENT_ID` and `TINA_TOKEN` are in Vercel Production and `.env.local`, and production was redeployed. The build command stays as it is. Still to add: Preview.
6. ✅ A test save from `/admin` was committed to `main` and deployed in about 3 minutes. Still to check: a save from **her** login, whose commit should show the TinaCloud bot as author and ДГ 52 as co-author.
7. Post-launch: she removes you from Seat 2, invites the second teacher, and adds them as a project collaborator.

## Questions to ask her (Bulgarian, ready to read out)

**Достъп и потребители**
1. Кой ще бъде вторият потребител, който ще качва съдържание (име и служебен имейл)? Кога да му/ѝ направим кратко обучение?
2. Имате ли достъп до официалната поща `info-2206985@edu.mon.bg` в момента? Тя ще бъде профилът на собственика в TinaCloud.
3. От какви устройства ще работите — служебен компютър, личен лаптоп? С кой браузър?

**Седмично меню**
4. Кой подготвя менюто и в какъв вид го получавате — Word таблица, сканиран PDF, снимка?
5. Кога обикновено получавате менюто за следващата седмица? (Сайтът вече сам показва менюто за текущата седмица, така че можете да го публикувате веднага щом го получите.)
6. Менюто за Ясла различава ли се всяка седмица, или само понякога?
7. Трябва ли да публикуваме и подписан/сканиран PDF на менюто (изискване на РЗИ или на общината)?

**Снимки и лични данни**
8. Имате ли писмени родителски съгласия за снимки? Важат ли за всички деца, или трябва да проверяваме по групи?
9. Кой е официалното Длъжностно лице по защита на данните (ДЛЗД), регистрирано в КЗЛД — име, имейл, телефон?
10. Може ли под снимките да се изписват имената на групите? (Имената на децата — не.)

**Съдържание**
11. Сграда 2: „Кукуш“ № 15 или № 1? Колко са активните групи и в коя сграда е всяка?
12. Можете ли да ни изпратите липсващите документи: годишен план, програмна система, бюджет 2025/2026, отчети за Q4 2025 и Q1 2026, протоколи на Обществения съвет, дневен режим, празничен календар?
13. Правилните PDF файлове за „Стратегия 2026–2029“ и „Етичен кодекс 2026–2027“ (в стария сайт двете връзки водят към един и същ файл).
14. Има ли раздел или информация, която липсва и бихте искали да добавим? Има ли нещо в стария сайт, което не искате да пренасяме?
15. Предстои ли ново лого или промяна на цветовете?

**Пускане и поддръжка**
16. ~~Кой има достъп до профила в SuperHosting, където е регистриран домейнът `ilindenche.net`? Кой ще изпрати писмото за смяна на DNS сървърите?~~ **Answered 2026-12-21:** she deals with SuperHosting and sends the email asking them to transfer the domain to Vercel ([`LAUNCH-RUNBOOK.md`](./LAUNCH-RUNBOOK.md) Phase 2).
17. ~~Хостингът на сайта — кой ще го плаща и нужна ли е фактура на името на градината?~~ **Answered 2026-12-21:** the developer handles Vercel; not tracked here.
18. Желана дата за пускане на новия сайт? Има ли събитие (прием, Коледа), преди което трябва да е готов?
19. Каква поддръжка очаквате след пускането — при проблем, за нови функции, с какъв срок за отговор?
20. Кой одобрява съдържанието преди публикуване — само Вие, или колегата публикува самостоятелно?
