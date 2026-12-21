# ДГ 52 „Илинденче“ (`ilindenche.net`)

Public website for Municipal Kindergarten No. 52 "Ilindenche" in Sofia, serving parents, prospective families, and municipal inspectors, managed directly by kindergarten staff.

**Bulgarian copy voice**: Warm, polite formal **„Вие“** (overrides the workspace informal „ти“ default).

## Content Types

**Събитие** (`EventPost`):
A dated kindergarten announcement or activity report with a cover photo, body text, and optional photo set.
_Avoid_: Новина, пост, публикация, статия

**Седмично меню** (`WeeklyMenu`):
The meal plan for a given week, published separately for each age unit.
_Avoid_: Меню за деня, хранителен режим, график за хранене

**Звено** (`AgeUnit`):
The age division of the kindergarten used to separate schedules and menus: **Ясла** (`nursery`, ages 1–3) and **Детска градина** (`kindergarten`, ages 3–7).
_Avoid_: Група (reserved for individual classroom groups), отдел, категория

**Документ** (`Document`):
An official downloadable institutional file (administrative act, form, budget report, public council record, or procurement record) published for parents and municipal oversight.
_Avoid_: Файл, прикачен файл, справка

**Категория документи** (`DocumentCategory`):
The institutional grouping under which a **Документ** is filed (e.g., *Административни*, *Бланки*, *Бюджет и отчети*, *Обществен съвет*, *Допълнителни образователни дейности*, *Документи при постъпване*, *Профил на купувача*).
_Avoid_: Раздел, папка, таг

**Албум** (`GalleryAlbum`):
A public collection of photographs from a single occasion or theme, displayed inside **Галерия** (`Gallery`).
_Avoid_: Папка със снимки, фотосесия

**Проект** (`Project`):
A municipal, national, or European educational program the kindergarten participates in (such as *Силен старт*, *София спортува*, or *БДП*).
_Avoid_: Програма (reserved for educational curriculum / daily schedule), инициатива

**Страница** (`StaticPage`):
An evergreen institutional page covering core kindergarten information, schedules, admissions guidance, contacts, or legal disclosures.
_Avoid_: Статична публикация, секция

## Institutional Structure & Alerts

**Група** (`ClassroomGroup`):
An individual classroom group (e.g., *„Мечо Пух“*, *„Делфин“*) belonging to a **Звено** and a **Сграда**, with its assigned teachers and staff.
_Avoid_: Клас, отделение

**Сграда** (`Building`):
One of the kindergarten's two physical locations in Sofia (*Сграда 1* on ул. „Пловдив“ № 25 and *Сграда 2* on ул. „Кукуш“ № 15).
_Avoid_: Филиал, база (unless specifically referring to *Материална база*)

**Извънредно съобщение** (`AnnouncementBanner`):
A site-wide dismissible notice toggled by staff for urgent closures, admissions windows, open days, or important parent alerts.
_Avoid_: Попъп, реклама, нотификация
