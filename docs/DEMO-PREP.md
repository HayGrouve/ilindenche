# Demo prep — meeting with the headmistress (December 2026)

Goal of the meeting: show the new site and the TinaCMS dashboard, answer her questions using [`CMS-GUIDE-BG.md`](./CMS-GUIDE-BG.md), and **register the official TinaCloud account together** (her = Seat 1 Owner, developer = Seat 2 Admin; see [ADR-0001](./adr/0001-vercel-pro-tina-r2-stack.md)).

## Status (as of 2026-12-14)

**Done**
- Site is live on Vercel production at `https://ilindenche.vercel.app`, matching `main` (PR #27, deployed 2026-12-10). Old `ilindenche.net` is untouched.
- Content migrated: 13 events, 33 documents, 11 groups, 13 static pages, 3 projects, 1 album, 5 weekly menus.
- Media served from the R2 staging bucket (`*.r2.dev`).
- CMS schema, Bulgarian labels and guardrails for non-technical staff are in place (PR #24).

**Not done / gaps**
| # | Gap | Impact | Next step |
|---|---|---|---|
| 1 | **TinaCloud not set up** — `NEXT_PUBLIC_TINA_CLIENT_ID` / `TINA_TOKEN` are empty locally and absent in Vercel | CMS only works on your machine in local mode | Register in the meeting (see below) |
| 2 | `/admin` returns **404** on Vercel until TinaCloud credentials exist | No hosted editor yet | **Build command fixed in #30**: `vercel.json` runs `tina:build` once `NEXT_PUBLIC_TINA_CLIENT_ID` and `TINA_TOKEN` are set. After the meeting, add both to Vercel (Production + Preview) and redeploy |
| 3 | S3/R2 env vars are set for **Production only**, not Preview | Uploads won't work on preview deploys | Add to Preview if you test CMS on previews |
| 4 | Vercel plan: ADR-0001 requires **Pro** before launch | Hobby ToS forbids non-personal use | Confirm who pays (~$20/mo) — see questions |
| 5 | Our menu is **one week behind**: we show 07.12 – 11.12.2026; ilindenche.net already has **14.12 – 18.12.2026** (checked 2026-12-14) | Looks stale in the demo | Good live demo: enter this week's menu in the meeting. The paste field needs the **Word file** (a PDF loses the table), so ask her to bring it. PDFs on the old site: Детска градина `/download-184/`, Ясла `/download-183/`. Its link „Меню 07 - 11.12.26 ЯСЛА“ (`/download-182/`) actually opens the 14–18.12 kindergarten menu, so mention it |
| 6 | DPO (ДЛЗД) in Settings is a placeholder | Legal page incomplete | Question 2 below |
| 7 | Issue #12 (staff content confirmations) still open | Blocks launch, not the demo | Walk through it in the meeting |
| 8 | Local media uploads returned **401** (missing `TINA_LOCAL_DEV`) | Image/PDF uploads failed in the demo | **Fixed** (#28/#29: `tina:dev` sets `TINA_LOCAL_DEV=true` and loads `.env.local`). Tested 2026-12-14: upload, resize to 1600px WebP, EXIF/GPS strip, Insert, and Delete all work against R2 |
| 9 | Uploads made during staging stored the **`https://pub-….r2.dev/…` URL** in content | Photos/PDFs added before launch would break once `*.r2.dev` is disabled at cutover | **Fixed in #29**: image/PDF fields and `beforeSubmit` store `https://media.ilindenche.net/…`; the site also tolerates stored `r2.dev` URLs. Real uploads are safe to save |

## Demo-day checklist
- [ ] `pnpm tina:dev` → open `http://localhost:3000/admin`, click **Enter Edit Mode**.
- [ ] Uploads are verified working (2026-12-14). If you demo an upload with a throwaway file, delete it from the Media Manager afterwards.
- [ ] Have this week's Word menu file ready to paste (the parser expects 5 rows × 6 columns; the header row is skipped automatically).
- [ ] Remember: in local mode **Save writes files on your disk only** — nothing reaches the live site until you commit and push. Say so when you demo, and afterwards either commit the real changes on a branch or `git restore content/` to discard them.
- [ ] Ask her to bring **access to the official mailbox** `info-2206985@edu.mon.bg` (TinaCloud sends a verification email).
- [ ] Print or open `docs/CMS-GUIDE-BG.md` and fill in your contact details in section 12.

## TinaCloud setup in the meeting (the Seat 1 / Seat 2 step)
1. She registers at TinaCloud with the official kindergarten email (no GitHub account needed) and verifies it from the mailbox.
2. She invites you as **Admin** (Seat 2) from the organization's user management.
3. You create the project, connect `HayGrouve/ilindenche` (`main` branch), and copy the Client ID + token.
4. `vercel env add NEXT_PUBLIC_TINA_CLIENT_ID` / `TINA_TOKEN` (Production + Preview), set the build command, redeploy, check `https://ilindenche.vercel.app/admin`.
5. Have her log in on the hosted `/admin` and save one small test change (e.g., toggle the announcement banner on and off), then confirm the redeploy appears in 2–3 minutes.
6. Post-launch: she removes you from Seat 2 and invites the second teacher.

## Questions to ask her (Bulgarian, ready to read out)

**Достъп и потребители**
1. Кой ще бъде вторият потребител, който ще качва съдържание (име и служебен имейл)? Кога да му/ѝ направим кратко обучение?
2. Имате ли достъп до официалната поща `info-2206985@edu.mon.bg` в момента? Тя ще бъде профилът на собственика в TinaCloud.
3. От какви устройства ще работите — служебен компютър, личен лаптоп? С кой браузър?

**Седмично меню**
4. Кой подготвя менюто и в какъв вид го получавате — Word таблица, сканиран PDF, снимка?
5. Кога искате новото меню да се появява на сайта — в петък следобед или в понеделник сутрин? (Сайтът показва менюто с най-късна дата.)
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
16. Кой има достъп до профила в SuperHosting, където е регистриран домейнът `ilindenche.net`? Кой ще изпрати писмото за смяна на DNS сървърите?
17. Хостингът на сайта — кой ще го плаща и нужна ли е фактура на името на градината?
18. Желана дата за пускане на новия сайт? Има ли събитие (прием, Коледа), преди което трябва да е готов?
19. Каква поддръжка очаквате след пускането — при проблем, за нови функции, с какъв срок за отговор?
20. Кой одобрява съдържанието преди публикуване — само Вие, или колегата публикува самостоятелно?
