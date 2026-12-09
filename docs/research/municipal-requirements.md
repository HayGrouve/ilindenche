# Bulgarian & Sofia Municipality Legal, Accessibility, and Institutional Requirements for `ilindenche.net`

**Subject**: Public website for Municipal Kindergarten No. 52 „Илинденче“ (`ДГ № 52 „Илинденче“`, ЕИК `000666066`, Район „Илинден“, Столична община)  
**Issue**: `HayGrouve/ilindenche#4` (informs `#7` Information Architecture & `#9` Visual Direction / Layouts)  
**Verified against primary sources**: December 2026 (`lex.bg`, `midt.gov.bg`, `sofia.bg`, `kg.sofia.bg`, `cpdp.bg`, `app.eop.bg`, `eur-lex.europa.eu`, and live inspection of `ilindenche.net`)

---

## Executive Summary & Mandatory Compliance Checklist

A Bulgarian municipal kindergarten website sits at the intersection of education law (**ЗПУО**), public finance transparency (**ЗПФ** / **Наредба за финансирането**), public-sector digital accessibility (**ЗЕУ** / **НОИИСРЕАУ**), freedom of information (**ЗДОИ**), data protection (**GDPR** / **ЗЗЛД** / **ЗЕТ**), public procurement (**ЗОП**), and **Столична община** local ordinances (admissions and extracurricular activities).

### Quick-Reference Compliance Checklist

| # | Area | Requirement | Legal Basis | Current `ilindenche.net` Status |
|---|---|---|---|---|
| 1 | **Достъпност** | Meet **EN 301 549 V3.2.1 (WCAG 2.1 AA)** + responsive design (`lang="bg"`, skip link, keyboard nav, contrast, alt text, accessible forms) | ЗЕУ чл. 58в; НОИИСРЕАУ чл. 39, ал. 2–3; Директива (ЕС) 2016/2102 | Partial (`lang="bg"` exists, legacy font-resizer widget; no full WCAG 2.1 AA compliance) |
| 2 | **Декларация за достъпност** | Publish **Страница** „Декларация за достъпност“ (linked from footer), updated annually, with feedback channel & complaint path to **МИДТ** | ЗЕУ чл. 58в, ал. 4–5 и чл. 58г (изм. ДВ, бр. 55/2026 г.); НОИИСРЕАУ чл. 39, ал. 4; Решение (ЕС) 2018/1523 | **Missing** |
| 3 | **Институционални документи (ЗПУО)** | Publish 5-year **Стратегия за развитие** (incl. **Програмна система**), **Правилник за дейността**, **Годишен план за дейността**, and **Етичен кодекс** | ЗПУО чл. 263, ал. 1, т. 1–5 и ал. 2–3; Наредба № 5/2016 г. чл. 29, ал. 1; ЗПУО чл. 175 / чл. 263, ал. 1, т. 14 | Partial (**Годишен план** & standalone **Програмна система** missing; stale 2023–2028 Strategy left on `/dokumenti/` root) |
| 4 | **Бюджет и отчети** | Publish approved annual budget (within 10 days), quarterly execution reports (by 5th of following month), and annual report (within 10 days) | ЗПУО чл. 290, ал. 3 и чл. 291; Наредба за финансирането чл. 9, ал. 1–2; ЗПФ чл. 133 и чл. 173 | Partial (missing 2025 & 2026 budgets; missing Q4 2025 & Q1 2026 reports) |
| 5 | **Обществен съвет** | Publish member roster, powers, meeting invitations (10 days prior), session protocols (within 3 days), and **annual activity report** | ЗПУО чл. 269; Правилник за обществените съвети чл. 11–12, чл. 17, ал. 1, т. 2, чл. 20, ал. 2, чл. 25, ал. 2 | Partial (roster only; **no protocols, invitations, powers, or annual report**) |
| 6 | **Профил на купувача** | Maintain link to **ЦАИС ЕОП** (`app.eop.bg`) buyer profile + explanatory notice (and any pre-2020 archive if applicable) | ЗОП чл. 36, чл. 36а (изм. ДВ, бр. 71/2026 г.), чл. 39а; ППЗОП чл. 19а | **Broken / Empty page** (`/za-nas/profil-na-kupuvacha.html` has no text or link) |
| 7 | **Допълнителни образователни дейности (ДОД)** | Publish competition announcements (7 days prior), commission protocols, and director's award orders | Правила за осъществяване на ДОД на СОС (Решение № 135/2017 г., изм.), чл. 8 и чл. 18, ал. 2 | Present (menu has typo `Добълнителни`; `/za-roditelite/dopalnitelni-deynosti.html` has a broken reference to „ДРУГИ“) |
| 8 | **Прием и постъпване** | Prominent link to **ИСОДЗ** (`kg.sofia.bg`), admissions guidance, and required entry/medical documents for both **Ясла** and **Детска градина** | Наредба за прием на деца на СОС | Present, but needs clearer `kg.sofia.bg` link and cleaner structure |
| 9 | **Достъп до обществена информация (ЗДОИ)** | Publish dedicated **Страница** „Достъп до информация“ (responsible person/contact, internal rules, fees/formats, annual report, annual published-categories list) | ЗДОИ чл. 3, ал. 2, т. 1, чл. 15 и чл. 15а (обновяване до 3 раб. дни) | **Missing** |
| 10 | **Лични данни (GDPR / ЗЗЛД)** | Publish **Политика за поверителност** with accurate controller data, **independent ДЛЗД (DPO)** contact, КЗЛД contact, and children's photo consent rules | GDPR чл. 6, 7, 8, 12–13, 37–39; ЗЗЛД чл. 25в и § 1, т. 17 | **Compliance risk**: Privacy Policy lists the Director as DPO (GDPR Art. 38(6) conflict of interest) and contradicts Terms of Use (which lists a different person) |
| 11 | **Бисквитки (Cookies)** | **Zero cookie consent popup needed** if the site sets **zero** analytics/marketing/third-party tracking cookies (strictly necessary cookies are exempt) | ЗЕТ чл. 4а, ал. 1 и ал. 4; Директива 2002/58/ЕО (ePrivacy), чл. 5(3) | No analytics currently; rebuild should keep zero tracking cookies & document this in Privacy Policy |
| 12 | **Брандиране и домейн (СО)** | No Sofia Municipality template, `.sofia.bg` domain, or pre-launch design approval required; keep `ilindenche.net` | Наредба за символиката и отличията на СО; НОИИСРЕАУ чл. 40 (обхват: администрации) | Compliant (keep `ilindenche.net` + clear institutional attribution to Столична община, Район „Илинден“) |

---

## 1. Web Accessibility (*Достъпност*)

### 1.1 Statutory Framework & 2026 Ministry Restructuring

Bulgaria transposed **Directive (EU) 2016/2102** on the accessibility of the websites and mobile applications of public sector bodies through:

1. **Закон за електронното управление (ЗЕУ)** — [`lex.bg/bg/laws/ldoc/2135555445`](https://www.lex.bg/bg/laws/ldoc/2135555445):
   - **Чл. 1, ал. 2** & **§ 1, т. 12 и т. 14 ДР**: Extends the law to *организации, предоставящи обществени услуги*, explicitly defining „обществени услуги“ to include **образователни** (educational) services. Municipal kindergartens therefore fall within the persons under чл. 1, ал. 2.
   - **Чл. 58в, ал. 1**: Requires ensuring accessibility of website and mobile application content in accordance with applicable harmonized standards.
   - **Important scope nuance — Чл. 58в, ал. 2, т. 1, б. „в“** (transposing Art. 1(4)(e) of Directive (EU) 2016/2102):
     > *„Задължението по ал. 1 не се отнася за: 1. интернет страниците и мобилните приложения на: ... в) училища, детски градини или ясли, за съдържанието, което не е свързано с предоставяни електронни административни услуги.“*
     - **Practical takeaway**: Strictly speaking, purely informational/news/gallery content of a kindergarten benefits from the statutory partial exemption, whereas anything tied to electronic administrative functions (downloadable forms/**Бланки**, admissions guidance, ЗДОИ requests, contact/inquiry forms, official public records) **is in scope**. In practice, building the entire rebuilt site to **EN 301 549 / WCAG 2.1 Level AA** is both straightforward in a modern component architecture and eliminates any legal ambiguity during municipal or ministerial audits.
   - **Чл. 58в, ал. 3**: Disproportionate burden (*прекомерна тежест*) exemption is permitted only after a documented assessment approved by the minister (see НОИИСРЕАУ чл. 39а below).
   - **Чл. 58в, ал. 4–5**: Requires publishing a **Декларация за достъпност** in a prominent place following **Commission Implementing Decision (EU) 2018/1523** and updating it **at least once per year**.
   - **Чл. 58г & чл. 59 (изм. — ДВ, бр. 55 от 16.06.2026 г.)**: **Critical 2026 update** — Following the June 2026 statutory amendment (*ДВ, бр. 55 от 16.06.2026 г.*), all references in ЗЕУ to the former *Министерство на електронното управление (МЕУ)* were replaced with **Министерство на иновациите и дигиталната трансформация (МИДТ)** (`https://midt.gov.bg/`). The **Министър на иновациите и дигиталната трансформация** is now the statutory monitoring and enforcement authority for web accessibility complaints under **чл. 58г, ал. 2** and **чл. 59**.

2. **Наредба за общите изисквания към информационните системи, регистрите и електронните административни услуги (НОИИСРЕАУ)** — [`lex.bg/bg/laws/ldoc/2136995819`](https://www.lex.bg/bg/laws/ldoc/2136995819):
   - **Чл. 39, ал. 2 (изм. — ДВ, бр. 80 от 2024 г.)**: Website content must comply with the **latest version of harmonized standard EN 301 549 published in the Official Journal of the European Union (OJEU)**, unless an exemption under ЗЕУ чл. 58в, ал. 2 or 3 applies.
   - **Чл. 39, ал. 3**: Public web interfaces must have **responsive/adaptive design** (*адаптивен дизайн и структура*) usable on both mobile and desktop devices.
   - **Чл. 39, ал. 4**: Mandates the exact contents of the **Декларация за достъпност**.
   - **Чл. 39а**: Details the disproportionate burden assessment procedure (requires submission of an initial assessment report to the minister and annual review; note that the sub-statutory text of чл. 39а still displays the pre-2026 МЕУ title pending alignment with ЗЕУ).

### 1.2 Applicable Technical Standard

- **Active legal standard (as of December 2026)**: **EN 301 549 V3.2.1 (2021-03)** (*Accessibility requirements for ICT products and services*), which incorporates **WCAG 2.1 Level A and Level AA** for web content and non-web documents (PDFs/Office files). Confirmed on the official МИДТ monitoring page: [`midt.gov.bg/bg/digital-transformation/control/accessibility`](https://midt.gov.bg/bg/digital-transformation/control/accessibility).
- **Upcoming horizon**: ETSI published **EN 301 549 V4.1.1** (aligning with **WCAG 2.2 Level AA**) in September 2026, pending formal citation in the OJEU. Because НОИИСРЕАУ чл. 39, ал. 2 dynamically references the *latest OJEU-published version*, designing our components to satisfy **WCAG 2.2 AA** extras (e.g., 24×24px minimum target size, unobscured focus indicators, no dragging-only interactions) future-proofs `ilindenche.net` at near-zero extra cost.

### 1.3 Mandatory *Декларация за достъпност* (Structure & Official Template)

Official methodologies, checklists, and reference wording are published by **МИДТ**:
- Overview: [`midt.gov.bg/bg/digital-transformation/control/accessibility`](https://midt.gov.bg/bg/digital-transformation/control/accessibility)
- Methodologies & checklists (Annexes 1–8): [`midt.gov.bg/bg/digital-transformation/control/materials`](https://midt.gov.bg/bg/digital-transformation/control/materials)
- Live 2026 reference declaration following Commission Implementing Decision (EU) 2018/1523: [`midt.gov.bg/bg/declaration-accessibility`](https://midt.gov.bg/bg/declaration-accessibility)

Per **ЗЕУ чл. 58в, ал. 4**, **ЗЕУ чл. 58г**, **НОИИСРЕАУ чл. 39, ал. 4**, and **Решение за изпълнение (ЕС) 2018/1523**, the dedicated **Страница** `/deklaratsiya-za-dostapnost` (linked prominently from the global footer on every page) must contain:

1. **Header dates**: Дата на първоначално изготвяне & Дата на последно преразглеждане/актуализация (reviewed at least annually per ЗЕУ чл. 58в, ал. 5).
2. **Commitment statement**: Statement that **ДГ № 52 „Илинденче“** is committed to making its website accessible in accordance with **чл. 58в от ЗЕУ** and **чл. 39 и чл. 39а от НОИИСРЕАУ**.
3. **Section I — Scope (*Обхват*)**: Exact URL (`https://ilindenche.net`).
4. **Section II — Standard (*Стандарт*)**: `EN 301 549 V3.2.1 (2021-03)`, incorporating **WCAG 2.1, нива А и АА**.
5. **Section III — Preparation Method (*Метод за изготвяне*)**: Self-assessment by the kindergarten/developer (*Самооценка*) or third-party audit, referencing the МИДТ methodology.
6. **Section IV — Compliance Status (*Статус на съответствие*)**: One of three statutory tiers — *Напълно съответства*, *Частично съответства*, or *Не съответства*. (For a kindergarten site hosting legacy scanned PDFs, **Частично съответства** is the honest, audit-proof declaration.)
7. **Section V — Non-Accessible Content (*Недостъпно съдържание*)**: Explicit list of any non-conforming items, statutory exemptions (e.g., legacy scanned PDF documents published prior to rebuild or received from external institutions/suppliers; third-party embedded content outside the kindergarten's control per ЗЕУ чл. 58в, ал. 2, т. 2, б. „в“; and content outside electronic administrative services per чл. 58в, ал. 2, т. 1, б. „в“), and accessible alternatives (e.g., requesting an accessible copy or verbal/written information via phone/email).
8. **Section VI — Feedback & Contact Mechanism (*Обратна връзка и данни за контакт*)**: Kindergarten email, phone, physical address (Сграда 1 & Сграда 2), and online contact form for reporting accessibility barriers, using polite formal **„Вие“** copy (e.g., *„Ако срещнете затруднения с достъпността на съдържанието, моля, свържете се с нас...“*).
9. **Section VII — Enforcement Procedure (*Процедура по прилагане*)**:
   - Response deadline of the kindergarten (standard practice per МИДТ: **до 1 месец** или **до 2 месеца** от постъпване на сигнала).
   - Right under **чл. 58г, ал. 2 от ЗЕУ** to file a complaint (*жалба*) with the **Министър на иновациите и дигиталната трансформация** if the kindergarten fails to respond within the stated deadline or fails to implement the promised remedial measures:
     - **ССЕВ**: [`https://edelivery.egov.bg/`](https://edelivery.egov.bg/) (адресат: *Министерство на иновациите и дигиталната трансформация*)
     - **Електронна поща**: `docs@midt.government.bg`
     - **Пощенски адрес / Деловодство**: гр. София 1000, ул. „Княз Александър I“ № 12, тел. `+359 2 807 5381` (Деловодство) / `+359 2 949 2119` (сигнали за достъпност), раб. време: пон.–пет., 09:00–17:30 ч. (източник: [`midt.gov.bg/bg/contacts`](https://midt.gov.bg/bg/contacts) и [`midt.gov.bg/bg/declaration-accessibility`](https://midt.gov.bg/bg/declaration-accessibility)).

### 1.4 Practical Accessibility Checklist for the Rebuilt Site

- **Document semantics**: `<html lang="bg">`, single `<h1>` per page, sequential headings (`h1` → `h2` → `h3`), ARIA landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`).
- **Skip navigation**: Visually hidden „Към основното съдържание“ skip link as the first focusable element.
- **Keyboard navigation & focus**: Full Tab/Shift+Tab/Enter/Escape operability (menus, mobile drawer, **Галерия** lightbox, document filters), high-contrast `:focus-visible` outlines, zero keyboard traps.
- **Color contrast & typography**: Text contrast ≥ **4.5:1** (≥ **3:1** for large text ≥ 18pt/14pt bold and UI icons/borders); never convey meaning by color alone (e.g., **Ясла** vs. **Детска градина** badges must include text labels); readable Bulgarian Cyrillic fonts supporting 200% browser zoom without horizontal scrolling (replaces the broken legacy jQuery font-resizer widget!).
- **Images & media**: Meaningful `alt` text on **Събитие** cover images and **Албум** photos (prompted as a field in the staff CMS); empty `alt=""` on purely decorative illustrations.
- **Forms & links**: Explicit `<label for>`, descriptive error messages bound via `aria-describedby`, meaningful link text (avoid bare „Изтегли“ / „Виж тук“ — include the **Документ** title and format/size, e.g., `Правилник за дейността 2026–2027 (PDF, 420 KB)`).
- **PDF accessibility caveat (critical for kindergartens!)**: Kindergarten staff routinely scan signed paper documents (budgets, protocols, director orders) as image-only PDFs, which are completely unreadable to screen readers.
  - **Architecture mitigation**: Publish evergreen institutional texts (**Седмично меню**, **Дневен режим**, **Обществен съвет** roster, **Прием** requirements, **Контакти**) as **native semantic HTML** rather than PDFs.
  - **Editorial guidance**: When uploading a **Документ** (Word/Excel), export directly to tagged PDF (*Файл → Запази като PDF* with document structure tags) instead of printing and scanning; when a wet-signed/stamped scan is unavoidable (e.g., official municipal order or protocol), attach an HTML summary or plain-text metadata alongside it, and disclose scanned archive documents honestly in Section V of the **Декларация за достъпност**.

---

## 2. Mandatory Public Documents & Institutional Disclosures

### 2.1 Education & Institutional Governance (**ЗПУО** & **МОН**)

1. **ЗПУО чл. 263, ал. 1, т. 1–5, ал. 2 и ал. 3 (изм. — ДВ, бр. 11 от 2023 г.)** — [`lex.bg/bg/laws/ldoc/2136641509`](https://www.lex.bg/bg/laws/ldoc/2136641509):
   - Explicitly mandates that documents adopted by the Pedagogical Council under `чл. 263, ал. 1, т. 1–5` (as applicable to kindergartens per `ал. 2`) **must be published on the kindergarten's website**:
     - **Стратегия за развитие на детската градина** за следващите **5 години** с приложени план за действие и финансиране (`чл. 263, ал. 1, т. 1`, covering the 9 mandatory strategic areas in `чл. 263, ал. 4`).
     - **Програмна система** — per **Наредба № 5 от 3.06.2016 г. за предучилищното образование, чл. 29, ал. 1** ([`lex.bg/bg/laws/ldoc/2136850647`](https://www.lex.bg/bg/laws/ldoc/2136850647)), the *Програмна система* is legally **part of the Стратегия за развитие** (*„като част от стратегията за развитието на детската градина“*), so it must be published either within the Strategy PDF or as a clearly linked companion **Документ**.
     - **Правилник за дейността на детската градина** (`чл. 263, ал. 1, т. 2`).
     - **Годишен план за дейността на детската градина** (`чл. 263, ал. 1, т. 5`).
     - *(Note: `т. 3` Училищен учебен план and `т. 4` Форми на обучение apply to schools; for kindergartens, organizational forms of preschool education—целодневна/полудневна/почасова/самостоятелна per Наредба № 5 чл. 14—are covered in the Правилник за дейността and Програмна система.)*
2. **Етичен кодекс**:
   - **ЗПУО чл. 175, ал. 3** explicitly mandates website publication for schools (*„Етичният кодекс се публикува на интернет страницата на училището“*); kindergartens adopt an *Етичен кодекс* per `чл. 263, ал. 1, т. 14` & `ал. 2` and routinely publish it on their website (including `ilindenche.net`). **Keep in *Административни*.**

### 2.2 Budget & Financial Reports (*Бюджет и отчети*)

1. **ЗПУО чл. 290, ал. 3** & **чл. 291**:
   - Delegated-budget kindergartens **must publish their approved budget and execution report on their website** (`чл. 290, ал. 3`). The Director also presents quarterly budget execution reports to the **Обществен съвет** and staff assembly (`чл. 291`).
2. **Наредба за финансирането на институциите в системата на предучилищното и училищното образование, чл. 9, ал. 1–2** — [`lex.bg/bg/laws/ldoc/2137177162`](https://www.lex.bg/bg/laws/ldoc/2137177162):
   - Sets strict statutory publication deadlines on the kindergarten's website:
     - **Утвърден бюджет**: within **10 days** of approval by the primary budget holder (Столична община).
     - **Тримесечни отчети за изпълнението на бюджета**: by the **5th day of the month** following the month the report was prepared.
     - **Годишен отчет за изпълнението на бюджета**: within **10 days** of the submission deadline set by Столична община.
3. **Закон за публичните финанси (ЗПФ), чл. 133 и чл. 173** — [`lex.bg/bg/laws/ldoc/2135837967`](https://www.lex.bg/bg/laws/ldoc/2135837967):
   - **Чл. 173** imposes a personal administrative fine (**100–500 BGN**, doubled on repeat offense) on the responsible official for failing to publish required budget documents on the website.

### 2.3 Public Council (*Обществен съвет*)

Governed by **ЗПУО чл. 269** and **Правилник за създаването, устройството и дейността на обществените съвети към детските градини и училищата** (МОН, ДВ, бр. 75/2016 г.) — [`lex.bg/bg/laws/ldoc/2136905718`](https://www.lex.bg/bg/laws/ldoc/2136905718):

- **Чл. 11, ал. 1, т. 2 & чл. 12, ал. 2, т. 3**: Announcements for parent assemblies electing Public Council members **must be published on the kindergarten's website**, and invitations reference the website where the Council's powers (*правомощия*) are posted.
- **Чл. 17, ал. 1, т. 2**: The Public Council's **annual activity report** (*годишен отчет за дейността си за предходната учебна година*) **must be published on the kindergarten's website** (mandatory, cumulative with the physical noticeboard and parent meeting).
- **Чл. 20, ал. 2**: Invitations and agendas for sessions are posted on the noticeboard **and/or the website** at least **10 days** before the session.
- **Чл. 25, ал. 2**: Session **protocols** (*протоколи*) are registered and posted on the noticeboard **and/or the website** within **3 days** after each session.
- **Recommended structure on `ilindenche.net`**: Display current **състав** (chair, municipal representative, members, alternates) + brief summary of **правомощия** in HTML, followed by chronological **Документи** grouped by school year (покани, протоколи/решения, годишни отчети).

### 2.4 Buyer Profile (*Профил на купувача* — **ЗОП** & **ЦАИС ЕОП**)

Governed by **Закон за обществените поръчки (ЗОП), чл. 36, чл. 36а, чл. 37, чл. 39а** ([`lex.bg/bg/laws/ldoc/2136735703`](https://www.lex.bg/bg/laws/ldoc/2136735703)) and **ППЗОП чл. 19а** ([`lex.bg/bg/laws/ldoc/2136789316`](https://www.lex.bg/bg/laws/ldoc/2136789316)):

- **Transition to ЦАИС ЕОП (`app.eop.bg`)**: Under **ЗОП чл. 36а, ал. 1** (in force since 01.01.2020) and **чл. 39а**, the legally authoritative *Профил на купувача* is hosted **exclusively on the centralized electronic platform ЦАИС ЕОП** (`https://app.eop.bg/`), where each procurement has an electronic file containing decisions, notices, tender docs, protocols, contracts, annexes, and—since **07.08.2026** per **ЗОП чл. 36а, ал. 1, т. 4 и чл. 230а** (*ДВ, бр. 71 от 2026 г.*)—annual indicative procurement schedules by November 30.
- **How this works for ДГ № 52 „Илинденче“**: Major procurements (food deliveries, building/roof repairs for ул. „Пловдив“ № 25 and ул. „Кукуш“ № 1) are typically tendered centrally by **Столична община – Район „Илинден“** on `app.eop.bg`, though ДГ № 52 „Илинденче“ is an independent public contracting entity (ЕИК `000666066`) if it runs direct ZOP procedures.
- **What must remain on `ilindenche.net`**:
  1. Do **not** leave a blank page (as currently exists at `/za-nas/profil-na-kupuvacha.html`).
  2. Maintain a clean **Страница** (or **Категория документи**) „Профил на купувача“ that:
     - Explains that all public procurements under ЗОП are published in **ЦАИС ЕОП** pursuant to чл. 36а от ЗОП;
     - Provides a direct external link to the kindergarten's ЦАИС ЕОП profile (confirm exact `app.eop.bg/buyer/<id>` URL with staff/accountant) and/or **Столична община – Район „Илинден“**'s buyer profile on `app.eop.bg`;
     - Preserves a clearly labeled „Архив (преди 2020 г.)“ subsection *only if* the kindergarten still has pre-ЦАИС ЕОП records subject to audit retention (none are currently hosted on `ilindenche.net`).

### 2.5 Sofia Municipality Extracurricular Activities (*Допълнителни образователни дейности — ДОД*)

Governed by **Правила за осъществяване на допълнителни образователни дейности в общинските детски градини на територията на Столична община** (приети с Решение № 135 по Протокол № 30 от 06.04.2017 г. на СОС, изм. с Решение № 795 от 21.12.2017 г. и Решение № 166 от 14.05.2020 г., публикувани на [`sofia.bg`](https://www.sofia.bg)):

- **Чл. 8**: The competition announcement (*обява за конкурс*) for selecting ДОД providers (English, applied arts, folk dance, sports, etc.) **must be published on the kindergarten's website** within **7 days** before the competition start date (as well as on `sofia.bg` and the district administration noticeboard).
- **Чл. 18, ал. 2**: The competition commission's **protocol** (*протокол*) and the Director's **order** (*заповед*) naming the winning provider **must be published on the kindergarten's website**.
- **Recommendation**: Keep **Категория документи** „Допълнителни образователни дейности“ cleanly organized by school year and activity (обяви, протоколи, заповеди), and keep a parent-friendly overview **Страница** linking directly to the active activities and official documents.

### 2.6 Admissions (*Прием* & *Документи при постъпване*)

Governed by **Наредба за прием на деца в общинските самостоятелни детски ясли, детски градини и в подготвителните групи в общинските училища на територията на Столична община** (СОС):

- All applications, family profiles, point rankings, and free-spot updates are managed centrally through **ИСОДЗ** — [`https://kg.sofia.bg`](https://kg.sofia.bg).
- **What belongs on `ilindenche.net`**:
  - Prominent, direct link to [`https://kg.sofia.bg`](https://kg.sofia.bg) (including the official Sofia Municipality admissions ordinance and ranking calendar) + note that parents unable to register online may submit a paper request in person at the kindergarten for same-day entry by the Director.
  - Clear checklist of **Документи при постъпване** and required medical tests (separated by **Звено**: **Ясла** vs. **Детска градина**), plus adaptation guidance and downloadable **Бланки** (absence requests, parent agreements).

### 2.7 Access to Public Information (**ЗДОИ** — *Достъп до информация*)

Governed by **Закон за достъп до обществена информация (ЗДОИ), чл. 3, ал. 2, т. 1, чл. 15 и чл. 15а** — [`lex.bg/bg/laws/ldoc/2134929408`](https://www.lex.bg/bg/laws/ldoc/2134929408):

- As a municipal educational institution funded from the public budget, a municipal kindergarten is a public-law organization (*публичноправен субект / публичноправна организация*) under **ЗДОИ чл. 3, ал. 2, т. 1**.
- **Чл. 15а, ал. 1–4** mandates a dedicated section **„Достъп до информация“** on the website containing:
  1. Contact details, email, phone, and office hours of the person/office receiving ЗДОИ requests (`чл. 15, ал. 1, т. 4`);
  2. Internal rules for providing access to public information, request form template (*образец на заявление*), cost norms per Ministry of Finance order (`чл. 20, ал. 2`), and reuse rules/formats (`чл. 15, ал. 1, т. 11`, `чл. 15а, ал. 2`);
  3. Annual summary report on received ЗДОИ requests (`чл. 15, ал. 2` & `чл. 15а, ал. 2`);
  4. Annually updated list of categories of information subject to online publication and available formats (`чл. 15а, ал. 3`).
- Updates under `чл. 15` must be published within **3 business days** of adoption (`чл. 15а, ал. 4`).

### 2.8 Gap Analysis: Current `ilindenche.net` Categories vs. Statutory Requirements

| Current `ilindenche.net` Page / Category | What Exists Today | Gaps / Issues Flagged for Rebuild |
|---|---|---|
| `/dokumenti/` (index) | Lists outdated `СТРАТЕГИЯ за развитие 2023-2028г.` and generic `Правилник за дейността` | Duplicates and conflicts with `/dokumenti/administrativni.html` (which has 2026–2029 Strategy). Make `/dokumenti/` a unified filterable index across all **Категории документи**. |
| `Административни` | Етичен кодекс 2026–2027, Правилник за дейността 2026–2027, Стратегия за развитие 2026–2029 | **Missing**: **Годишен план за дейността** (mandatory per ЗПУО чл. 263, ал. 1, т. 5 & ал. 3) and explicit **Програмна система** (part of Strategy per Наредба № 5 чл. 29, ал. 1; verify whether embedded inside Strategy PDF or needs separate upload). |
| `Бланки` | Two absence-request PDFs (ясла/I група & II–IV група) | Good; consider adding ЗДОИ request template and parent photo consent declaration template (for reference). |
| `Бюджет и отчети` | Q2–Q3 2026, Q1–Q3 2025, Q1–Q4 2024, `Бюджет 2024г` | **Gaps**: Missing **Бюджет 2025**, **Бюджет 2026**, **Отчет 4-то тримесечие / Годишен отчет 2025**, and **Отчет 1-во тримесечие 2026** (subject to Наредба за финансирането чл. 9 deadlines & ЗПФ чл. 173 fines). |
| `Обществен съвет` | Text roster for 2026/2027 only | **Missing**: **Годишен отчет на ОС** (mandatory per Правилник чл. 17, ал. 1, т. 2), session **протоколи** (чл. 25, ал. 2), **покани** (чл. 20, ал. 2), and statement of **правомощия** (чл. 11, ал. 1, т. 2). |
| `Допълнителни образователни дейности` | 2026 ДОД announcements, protocols, award orders | Good compliance with СОС Правила чл. 8 & чл. 18! Fix menu typo (`Добълнителни` → `Допълнителни`) and fix `/za-roditelite/dopalnitelni-deynosti.html` (currently a broken 1-line stub pointing to nonexistent „ДРУГИ“). |
| `Документи при постъпване` & `Прием` | Helpful medical checklists & adaptation FAQ | Add prominent link to **ИСОДЗ** (`https://kg.sofia.bg`) and Sofia Municipality admissions ordinance; deduplicate overlapping links between `Прием` and `Документи при постъпване`. |
| `Профил на купувача` (`/za-nas/profil-na-kupuvacha.html`) | **Completely empty page** | **Critical gap**: Add ЦАИС ЕОП (`app.eop.bg`) buyer profile link & statutory notice per ЗОП чл. 36а. |
| *(Missing)* `Декларация за достъпност` | Does not exist | **Must add** as a dedicated **Страница** linked in the global footer. |
| *(Missing)* `Достъп до информация (ЗДОИ)` | Does not exist | **Must add** as a dedicated **Страница** (or **Категория документи** + overview) linked in the footer / „Документи“. |
| `Политика за лични данни` & `Общи условия` | Both exist; outdated 2018 boilerplate | **Critical compliance bug**: Contradictory DPO names (Privacy Policy lists the kindergarten Director as DPO, while Terms of Use lists a different individual); Director as DPO violates GDPR Art. 38(6). Also missing explicit cookie statement and children's photo processing notice. |
| Navigation & footer typos | `Добълнителни`, `Седмчно меню`, `Почивин дни`, duplicate `Празничен календар` & `Седмично меню` URLs | Clean up all URLs and copy during rebuild. |

---

## 3. GDPR, Personal Data & Children's Photos (**КЗЛД** / **GDPR** / **ЗЗЛД** / **ЗЕТ**)

### 3.1 Mandatory *Политика за поверителност* & DPO (*ДЛЗД*) Requirements

Under **Regulation (EU) 2016/679 (GDPR), Articles 12–13 and 37–39** and **Закон за защита на личните данни (ЗЗЛД)** ([`lex.bg/bg/laws/ldoc/2135426048`](https://www.lex.bg/bg/laws/ldoc/2135426048)):

1. **Mandatory DPO (*Длъжностно лице по защита на данните — ДЛЗД*)**:
   - Under **GDPR Art. 37(1)(a)** in conjunction with **ЗЗЛД § 1, т. 17 ДР**, all public bodies—explicitly including municipal kindergartens—**must appoint a DPO**, **publish the DPO's contact details** on the website (**GDPR Art. 37(7)**), and **notify КЗЛД** (`cpdp.bg`).
   - **Conflict-of-interest rule (GDPR Art. 38(6) & КЗЛД guidance)**: The DPO cannot hold a senior management position that determines the purposes and means of processing—specifically, **the Director (*Директор*) of a kindergarten cannot serve as DPO** (self-monitoring conflict of interest). The DPO must be either a qualified non-management employee without conflicting duties or an external DPO under service contract.
   - **Action item for ДГ № 52 „Илинденче“ staff before launch**: The current `ilindenche.net` Privacy Policy lists the Director as DPO, while Terms of Use lists another individual. Before launch, confirm the legally appointed, КЗЛД-registered DPO and publish consistent, accurate DPO contact details (a dedicated DPO email/phone or external DPO contact; note that GDPR Art. 37(7) requires contact details, not necessarily a personal mobile number).
2. **Mandatory Disclosures in *Политика за поверителност* (GDPR Art. 13)**:
   - Full controller details: **ДГ № 52 „Илинденче“**, ЕИК `000666066`, addresses of Сграда 1 (ул. „Пловдив“ № 25) and Сграда 2 (ул. „Кукуш“ № 1), official email, phone.
   - DPO contact details.
   - Categories of personal data processed via the website (e.g., contact form inquiries: name, email, phone, message; technical server logs; published photos of children/staff with consent).
   - Purposes, legal bases (`GDPR Art. 6`), retention periods, and recipients (if any, e.g., hosting provider as processor under Art. 28).
   - Data subject rights (access, rectification, erasure, restriction, objection, withdrawal of consent under Art. 7(3)).
   - Supervisory authority contact: **Комисия за защита на личните данни (КЗЛД)**, гр. София 1592, бул. „Проф. Цветан Лазаров“ № 2, тел. `02 915 3 518`, email `kzld@cpdp.bg`, уебсайт [`https://www.cpdp.bg`](https://www.cpdp.bg).

### 3.2 Cookie Consent Banner Requirements — Zero-Tracking Verification

- **Primary Bulgarian statutory provision**: **Закон за електронната търговия (ЗЕТ), чл. 4а** ([`lex.bg/bg/laws/ldoc/2135530547`](https://www.lex.bg/bg/laws/ldoc/2135530547)), transposing **Article 5(3) of Directive 2002/58/EC (ePrivacy Directive)**.
- **Exact text of the statutory exemption (`ЗЕТ чл. 4а, ал. 4`)**:
  > *„Изискванията на ал. 1 не се прилагат по отношение на съхраняването на информация и предоставянето на достъп до нея, когато те са необходими за:*  
  > *1. предаването на съобщения по електронна съобщителна мрежа;*  
  > *2. предоставяне на услуга на информационното общество, изрично поискана от получателя на услуги на информационното общество.“*
- **Verified Answer**: **If `ilindenche.net` uses ZERO analytics, marketing, or third-party tracking cookies, NO cookie consent banner/popup is legally required.**
  - Strictly necessary first-party cookies (e.g., a session/auth cookie strictly on `/admin` for staff CMS login, or CSRF protection tokens) fall cleanly under `ЗЕТ чл. 4а, ал. 4, т. 2`.
  - **Watch out for hidden third-party embeds!** Embedding interactive Google Maps `<iframe>`, YouTube iframes, or Facebook Page plugins typically drops third-party tracking cookies before user interaction, which *would* trigger the prior opt-in consent requirement under **ЗЕТ чл. 4а, ал. 1** + **GDPR Art. 6(1)(a)** + **КЗЛД** guidance.
  - **Architecture recommendation**:
    - Use **zero** third-party analytics (no Google Analytics, no Meta Pixel; if basic traffic counts are ever desired, use cookieless server/edge analytics that store nothing on the user's device).
    - For the location map on **Контакти**, render a clean static/OpenStreetMap preview or a click-to-open link to Google Maps / Apple Maps (or click-to-load facade with explicit notice) so **zero third-party cookies** load on page visit.
    - Include a short, transparent **„Политика за бисквитки“** section inside the **Политика за поверителност** stating clearly (in polite formal „Вие“ voice) that `ilindenche.net` does not use advertising or tracking cookies and listing any strictly necessary technical cookies.

### 3.3 Publishing Children's Photos — Legal Note & Staff Editorial Guidelines

Under **GDPR Art. 6(1)(a)**, **Art. 7**, **Art. 8**, **ЗЗЛД чл. 25в**, and **КЗЛД** / **Закон за закрила на детето** practice:

- **Age of consent in Bulgaria (`ЗЗЛД чл. 25в`)**: For any child **under 14 years of age** (which covers 100% of kindergarten and nursery children), processing personal data based on consent—including recognizable photographs or videos—is lawful **only if consent is given by the parent or legal guardian** exercising parental rights.
- **Valid consent rules (`GDPR Art. 4(11) & Art. 7`)**:
  - Must be **written, informed, specific, granular, and freely given** (*Декларация за информирано съгласие*).
  - Must separate channels (e.g., internal classroom boards vs. public website `ilindenche.net` vs. social media/press) so parents can opt into some and decline others.
  - **Cannot be bundled** with kindergarten enrollment or participation in activities (`GDPR Art. 7(4)`).
  - **Right to withdraw at any time (`GDPR Art. 7(3)`)**: Upon a parent's written withdrawal, staff must promptly remove or obscure the child's image from existing **Събития** and **Албуми** on `ilindenche.net`.
- **Practical editorial & technical safeguards for the rebuilt CMS**:
  1. **Maintain a per-group consent roster** (checked before publishing any **Събитие** or **Албум**); if any child in a group photo lacks website consent, do not publish or crop/blur cleanly before upload.
  2. **Never publish children's full names** alongside recognizable photos on public pages (avoid pairing faces with personal identifiers).
  3. **Automatically strip EXIF metadata** (GPS coordinates, camera/phone device identifiers, timestamps) on image upload in our media pipeline.
  4. **Prefer activity/wide-angle/over-the-shoulder photos** that celebrate kindergarten life while minimizing biometric exposure.
  5. **Retention hygiene**: Periodically archive or remove photo **Албуми** of graduated cohorts according to the kindergarten's internal retention policy.

---

## 4. Sofia Municipality (*Столична община*) Branding, Domain, and Approval Rules

### 4.1 Template & Pre-Launch Design Approval

- **No mandatory template or municipal design sign-off exists.** Under **ЗПУО чл. 257–258**, municipal kindergartens are independent legal entities (*юридически лица*) managed by their Director on a delegated budget. Neither **ЗПУО**, **НОИИСРЕАУ**, nor **Столична община** (*Дирекция „Образование“*) mandates a standardized website template or requires formal municipal approval before launching a redesigned kindergarten website.
- **Scope of *Правила за институционална идентичност* (`НОИИСРЕАУ чл. 40`)**: The national institutional identity rules issued under **НОИИСРЕАУ чл. 40, ал. 1** apply formally to *„интернет страниците на администрациите“* (central executive bodies and municipal administrations such as `sofia.bg`), **not** to individual municipal kindergartens. Nevertheless, borrowing their high-level usability norms (clear institutional name in header, clean Bulgarian Cyrillic typography, predictable navigation, prominent contacts, legal footer) ensures audit-friendly clarity.
- **Internal governance**: Approval rests with the **Директор** of ДГ № 52 „Илинденче“ (with informational notice to the **Обществен съвет** and **Район „Илинден“** as good institutional practice).

### 4.2 Domain Name Rules

- **No `.sofia.bg` or `.bg` mandate for municipal kindergartens.** Empirical verification across Sofia municipal kindergartens shows wide, unrestricted use of `.net`, `.com`, `.bg`, `.eu`, and `.info` domains (e.g., `ilindenche.net`, `dg50.bg`, `129dg.bg`, `dg115.eu`, `dg25.info`, `dg35-sofia.com`, `dg-106.com`).
- **Recommendation**: **Retain `ilindenche.net`** (with enforced HTTPS/HSTS and proper DNS/ownership control held by the kindergarten) to preserve existing parent bookmarks, municipal directory links, and search rankings.

### 4.3 Municipal Crest (*Герб на Столична община*) & Visual Identity

- Governed by **Наредба за символиката и отличията на Столична община** (Решение № 23 по Протокол № 4 от 20.12.2007 г. на СОС, [`sofia.bg`](https://www.sofia.bg) / [`council.sofia.bg`](https://council.sofia.bg)):
  - The Coat of Arms of Sofia (*Герб на град София*) is mandatory on municipal buildings, seals, official municipal letterheads, and honors—**not** mandatory on a municipal kindergarten's website header.
  - If displayed, it must never be altered, recolored, or used in a manner that detracts from municipal dignity.
- **Recommended branding approach for `ilindenche.net`**:
  - Lead with **ДГ № 52 „Илинденче“**'s own warm identity/logo in the header.
  - Include clear, dignified institutional attribution in the header subtitle or footer: *„Общинска детска градина към Столична община, Район „Илинден““*, with official links to **Столична община** (`https://www.sofia.bg`), **ИСОДЗ — Прием** (`https://kg.sofia.bg`), **МОН** (`https://www.mon.bg`), and **РУО – София-град** (`https://edusofia.bg`).
  - Note: Sofia Municipality also provides the open-source typeface **Sofia Sans** (with full Bulgarian localized Cyrillic glyphs), which pairs nicely with warm kindergarten design if desired in issue `#9` (strictly optional, not required).

---

## 5. Primary Official Sources Cited

1. **Закон за електронното управление (ЗЕУ)** — чл. 1, ал. 2; чл. 58в; чл. 58г (изм. ДВ, бр. 55 от 16.06.2026 г.); чл. 59; § 1, т. 12 и т. 14 ДР — [`https://www.lex.bg/bg/laws/ldoc/2135555445`](https://www.lex.bg/bg/laws/ldoc/2135555445)
2. **НОИИСРЕАУ** (ПМС № 3/2017 г.) — чл. 39, чл. 39а, чл. 40 — [`https://www.lex.bg/bg/laws/ldoc/2136995819`](https://www.lex.bg/bg/laws/ldoc/2136995819)
3. **Министерство на иновациите и дигиталната трансформация (МИДТ)** —
   - Достъпност на уебсайтове и мобилни приложения: [`https://midt.gov.bg/bg/digital-transformation/control/accessibility`](https://midt.gov.bg/bg/digital-transformation/control/accessibility)
   - Методики, указания и контролни листове: [`https://midt.gov.bg/bg/digital-transformation/control/materials`](https://midt.gov.bg/bg/digital-transformation/control/materials)
   - Образец / референтна декларация (2026): [`https://midt.gov.bg/bg/declaration-accessibility`](https://midt.gov.bg/bg/declaration-accessibility)
   - Контакти: [`https://midt.gov.bg/bg/contacts`](https://midt.gov.bg/bg/contacts)
   - ССЕВ (електронно подаване на жалби): [`https://edelivery.egov.bg/`](https://edelivery.egov.bg/)
4. **Directive (EU) 2016/2102** (Web Accessibility Directive, Art. 1(4)(e)) & **Commission Implementing Decision (EU) 2018/1523** (Model Accessibility Statement) — [`https://eur-lex.europa.eu/eli/dir/2016/2102/oj`](https://eur-lex.europa.eu/eli/dir/2016/2102/oj) and [`https://eur-lex.europa.eu/eli/dec_impl/2018/1523/oj`](https://eur-lex.europa.eu/eli/dec_impl/2018/1523/oj)
5. **Закон за предучилищното и училищното образование (ЗПУО)** — чл. 175, чл. 263 (изм. ДВ, бр. 11/2023 г.), чл. 269, чл. 290, ал. 3, чл. 291 — [`https://www.lex.bg/bg/laws/ldoc/2136641509`](https://www.lex.bg/bg/laws/ldoc/2136641509)
6. **Наредба № 5 от 3.06.2016 г. за предучилищното образование** — чл. 29 (Програмна система) — [`https://www.lex.bg/bg/laws/ldoc/2136850647`](https://www.lex.bg/bg/laws/ldoc/2136850647)
7. **Наредба за финансирането на институциите в системата на предучилищното и училищното образование** — чл. 9 — [`https://www.lex.bg/bg/laws/ldoc/2137177162`](https://www.lex.bg/bg/laws/ldoc/2137177162)
8. **Закон за публичните финанси (ЗПФ)** — чл. 133, чл. 173 — [`https://www.lex.bg/bg/laws/ldoc/2135837967`](https://www.lex.bg/bg/laws/ldoc/2135837967)
9. **Правилник за създаването, устройството и дейността на обществените съвети към детските градини и училищата** (МОН) — чл. 11–12, чл. 17, чл. 20, чл. 25 — [`https://www.lex.bg/bg/laws/ldoc/2136905718`](https://www.lex.bg/bg/laws/ldoc/2136905718)
10. **Закон за обществените поръчки (ЗОП)** — чл. 36, чл. 36а (изм. ДВ, бр. 71/2026 г.), чл. 37, чл. 39а, чл. 230а — [`https://www.lex.bg/bg/laws/ldoc/2136735703`](https://www.lex.bg/bg/laws/ldoc/2136735703); **ППЗОП** чл. 19а — [`https://www.lex.bg/bg/laws/ldoc/2136789316`](https://www.lex.bg/bg/laws/ldoc/2136789316); **ЦАИС ЕОП** — [`https://app.eop.bg/`](https://app.eop.bg/)
11. **Закон за достъп до обществена информация (ЗДОИ)** — чл. 3, ал. 2, т. 1; чл. 15; чл. 15а — [`https://www.lex.bg/bg/laws/ldoc/2134929408`](https://www.lex.bg/bg/laws/ldoc/2134929408)
12. **Закон за защита на личните данни (ЗЗЛД)** — чл. 25в, § 1, т. 17 ДР — [`https://www.lex.bg/bg/laws/ldoc/2135426048`](https://www.lex.bg/bg/laws/ldoc/2135426048); **КЗЛД** — [`https://www.cpdp.bg/`](https://www.cpdp.bg/)
13. **Закон за електронната търговия (ЗЕТ)** — чл. 4а (cookies / ePrivacy transposition) — [`https://www.lex.bg/bg/laws/ldoc/2135530547`](https://www.lex.bg/bg/laws/ldoc/2135530547)
14. **Столична община (СОС)**:
    - *Правила за осъществяване на допълнителни образователни дейности в общинските детски градини на територията на Столична община* (Решение № 135/06.04.2017 г., изм. Решение № 795/2017 г. и № 166/2020 г.) — чл. 8, чл. 18, ал. 2 — [`https://www.sofia.bg`](https://www.sofia.bg)
    - *Наредба за прием на деца в общинските самостоятелни детски ясли, детски градини и в подготвителните групи в общинските училища на територията на Столична община* & **ИСОДЗ** — [`https://kg.sofia.bg`](https://kg.sofia.bg)
    - *Наредба за символиката и отличията на Столична община* (Решение № 23/20.12.2007 г.) — [`https://council.sofia.bg`](https://council.sofia.bg)
