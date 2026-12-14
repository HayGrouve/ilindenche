import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  ClockIcon,
  HouseLineIcon,
  PhoneIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import { EventCard } from "@/components/editorial/EventCard";
import { GroupNameTags } from "@/components/home/GroupNameTags";
import { HeroCourtyard } from "@/components/home/HeroCourtyard";
import { Reveal } from "@/components/home/Reveal";
import { BuildingMapFigure } from "@/components/pages/BuildingMapFigure";
import { NextClosureLine } from "@/components/pages/NextClosureLine";
import { TodayMenuHomeCard } from "@/components/pages/TodayMenuHomeCard";
import {
  getSofiaTodayInfo,
  keepNumeroTogether,
  toTelHref,
} from "@/components/pages/format-bg";
import {
  BAND_PADDING,
  CONTACT_LINK,
  FACT_LIST_HALF,
  FACT_TERM,
  PAGE_CONTAINER,
} from "@/components/pages/page-parts";
import {
  getAllGroups,
  getLatestEvents,
  getLatestWeeklyMenu,
  getSiteSettings,
} from "@/lib/content";
import { resolveMenuForUnit } from "@/lib/menu-parser";
import type { BuildingId } from "@/lib/types";

const BUILDING_PHOTOS: Readonly<
  Record<BuildingId, { src: string; alt: string }>
> = {
  "building-1": {
    src: "/images/sgrada-1.jpg",
    alt: "Сграда 1 на ДГ № 52 „Илинденче“ на ул. „Пловдив“ № 25 със зелен двор и детски площадки",
  },
  "building-2": {
    src: "/images/sgrada-2.jpg",
    alt: "Сграда 2 на ДГ № 52 „Илинденче“ на ул. „Кукуш“ № 15 със слънчев озеленен двор и площадки за игра",
  },
};

export const metadata: Metadata = {
  title: {
    absolute: "ДГ № 52 „Илинденче“ – София | Общинска детска градина",
  },
  description:
    "Официален сайт на Общинска детска градина № 52 „Илинденче“ в район „Илинден“, София. Седмично меню, прием през ИСОДЗ (kg.sofia.bg), бланки, събития и контакти на Сграда 1 и Сграда 2.",
  alternates: {
    canonical: "/",
  },
};

/** Link tiles next to the „Днес в чинията“ widget (which covers the menu).
    One solid fill each: linden green, apricot, sky. Text is white on green
    and ink on the two tints. */
const LINK_TILES = [
  {
    title: "Прием",
    description:
      "Свободни места и кандидатстване през ИСОДЗ (kg.sofia.bg), записване и документи при постъпване.",
    href: "/za-roditelite/priem#svobodni-mesta",
    fill: "bg-brand text-white hover:bg-brand-hover focus-visible:outline-white focus-visible:outline-offset-[-7px]",
  },
  {
    title: "Бланки за отсъствие",
    description:
      "Заявления за отсъствие по семейни причини за Ясла и I-IV група и какво да направите при болест.",
    href: "/za-roditelite/otsastviya",
    fill: "bg-tint-apricot text-foreground hover:bg-tint-apricot-hover",
  },
  {
    title: "Контакти",
    description:
      "Адреси, телефони, приемно време и карти за Сграда 1 и Сграда 2.",
    href: "/kontakti",
    fill: "bg-tint-sky text-foreground hover:bg-tint-sky-hover",
  },
] as const;

/** Term and value in the marigold facts panel (ink text only). */
const FACT_ICON =
  "grid size-11 shrink-0 place-items-center rounded-full bg-white/45 text-foreground";
const STRIP_TERM = "type-meta font-semibold text-foreground";
const STRIP_VALUE = "type-h3 font-bold text-foreground";

/** Heading row of a band: h2 on the left, its text links on the right. */
const BAND_HEADER =
  "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2";

export default function HomePage() {
  const settings = getSiteSettings();
  const latestEvents = getLatestEvents(3);
  const latestMenu = getLatestWeeklyMenu();
  const groups = getAllGroups();

  const resolvedKindergarten = latestMenu
    ? resolveMenuForUnit(latestMenu, "kindergarten")
    : null;
  const resolvedNursery = latestMenu
    ? resolveMenuForUnit(latestMenu, "nursery")
    : null;
  const initialTodayIso = getSofiaTodayInfo().isoDate;

  const buildings = [settings.building1, settings.building2];
  const buildingLabels = Object.fromEntries(
    buildings.map((building) => [building.id, building.label])
  );
  const nurseryGroupCount = groups.filter(
    (group) => group.ageUnit === "nursery"
  ).length;
  const kindergartenGroupCount = groups.length - nurseryGroupCount;

  return (
    // Full-bleed solid bands; each keeps its content in the shared container.
    // data-flush-footer: the last band meets the forest footer directly.
    <div data-flush-footer>
      {/* 1. Hero on the sun band: welcome + the two building photos in a
          sunlit courtyard. The bottom padding leaves room for the facts
          panel, which overlaps the band edge. */}
      <section
        aria-labelledby="hero-heading"
        className="overflow-x-clip bg-band-sun"
      >
        <div
          className={`${PAGE_CONTAINER} grid grid-cols-1 items-center gap-x-10 gap-y-12 pt-10 pb-28 md:pb-32 lg:grid-cols-12 lg:pt-14 lg:pb-36`}
        >
          <div className="lg:col-span-7">
            <h1
              id="hero-heading"
              className="type-display font-extrabold text-foreground"
            >
              <span className="lg:block">Добре дошли в </span>
              <span className="lg:whitespace-nowrap">
                {keepNumeroTogether(settings.shortName)}
              </span>
            </h1>
            <p className="mt-6 max-w-[46ch] type-lead text-foreground">
              Грижим се за Вашите деца от 1 до 7 години в две уютни сгради със
              зелени дворове в район „Илинден“.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/sedmichno-menyu" className="btn-pill">
                Седмично меню
              </Link>
              <Link href="/za-roditelite/priem" className="btn-pill-outline">
                Прием
              </Link>
            </div>
          </div>

          <div className="px-3 sm:px-6 lg:col-span-5 lg:px-0">
            <HeroCourtyard
              upper={BUILDING_PHOTOS["building-2"]}
              lower={BUILDING_PHOTOS["building-1"]}
            />
          </div>
        </div>
      </section>

      {/* 2. Facts on a marigold panel that sits half on the hero band */}
      <div className={`${PAGE_CONTAINER} relative -mt-16 md:-mt-20`}>
        <dl className="grid grid-cols-1 gap-x-8 gap-y-6 rounded-2xl bg-brand-accent px-6 py-7 shadow-soft sm:grid-cols-3 sm:px-8 lg:px-10 lg:py-9">
          <div className="flex items-start gap-4">
            <span aria-hidden="true" className={FACT_ICON}>
              <ClockIcon className="size-6" />
            </span>
            <div>
              <dt className={STRIP_TERM}>Работно време</dt>
              <dd className={`${STRIP_VALUE} tabular-nums`}>
                07:00 - 19:00 ч.
              </dd>
              <dd className="text-foreground">от понеделник до петък</dd>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <span aria-hidden="true" className={FACT_ICON}>
              <HouseLineIcon className="size-6" />
            </span>
            <div>
              <dt className={STRIP_TERM}>Сгради</dt>
              <dd className={STRIP_VALUE}>
                {settings.building1.label} и {settings.building2.label}
              </dd>
              <dd className="text-foreground">в район „Илинден“</dd>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <span aria-hidden="true" className={FACT_ICON}>
              <UsersThreeIcon className="size-6" />
            </span>
            <div>
              <dt className={STRIP_TERM}>Групи</dt>
              <dd className={`${STRIP_VALUE} tabular-nums`}>
                {groups.length} групи
              </dd>
              <dd className="text-foreground">Ясла и Детска градина</dd>
            </div>
          </div>
        </dl>
        <NextClosureLine
          closures={settings.closures}
          initialTodayIso={getSofiaTodayInfo().isoDate}
          className="mt-4 px-1 text-foreground sm:px-2"
        />
      </div>

      {/* 3. Most-used: today's menu widget (large cell) + three solid link tiles */}
      <section aria-labelledby="quick-actions-heading">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
          <div className={BAND_HEADER}>
            <h2 id="quick-actions-heading" className="section-heading">
              Най-търсено от родителите
            </h2>
            <Link href="/dokumenti" className="link-text">
              Всички документи
            </Link>
          </div>

          <Reveal className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="reveal-item lg:col-span-7">
              <TodayMenuHomeCard
                kindergartenMenu={resolvedKindergarten}
                nurseryMenu={resolvedNursery}
                initialTodayIso={initialTodayIso}
              />
            </div>

            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1 lg:gap-6">
              {LINK_TILES.map((item, index) => (
                <li
                  key={item.href}
                  className="reveal-item flex"
                  style={{ "--reveal-i": index + 1 } as React.CSSProperties}
                >
                  <Link
                    href={item.href}
                    className={`tile-press group flex w-full flex-col justify-end gap-2 rounded-2xl p-6 lg:p-7 ${item.fill}`}
                  >
                    <ArrowUpRightIcon
                      aria-hidden="true"
                      weight="bold"
                      className="mb-auto size-6 self-end transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                    <h3 className="mt-3 type-h3 font-bold">{item.title}</h3>
                    <p>{item.description}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* 4. Latest Събития on a white band: date tile + title + summary */}
      <section aria-labelledby="latest-events-heading" className="bg-white">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
          <div className={BAND_HEADER}>
            <h2 id="latest-events-heading" className="section-heading">
              Последни събития
            </h2>
            <div className="flex items-baseline gap-6">
              <Link href="/galeriya" className="link-text">
                Галерия
              </Link>
              <Link href="/sabitiya" className="link-text">
                Всички събития
              </Link>
            </div>
          </div>

          {latestEvents.length === 0 ? (
            <p className="mt-8 max-w-[60ch]">
              Все още няма публикувани събития. Следете този раздел за предстоящи
              празници и инициативи в детската градина.
            </p>
          ) : (
            <Reveal as="ul" className="mt-4 divide-y divide-border">
              {latestEvents.map((event, index) => (
                <li
                  key={event.slug}
                  className="reveal-item"
                  style={{ "--reveal-i": index } as React.CSSProperties}
                >
                  <EventCard event={event} />
                </li>
              ))}
            </Reveal>
          )}
        </div>
      </section>

      {/* 5. The Групи as name tags on the soft honey band */}
      <section aria-labelledby="groups-heading" className="bg-band-warm">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING} text-center`}>
          <h2 id="groups-heading" className="section-heading">
            Нашите групи
          </h2>
          <p className="mx-auto mt-3 max-w-[62ch]">
            Децата растат в {groups.length} групи: {nurseryGroupCount} в звено
            Ясла и {kindergartenGroupCount} в звено Детска градина.
          </p>

          <div className="mt-10">
            <GroupNameTags groups={groups} buildingLabels={buildingLabels} />
          </div>

          <p className="mt-8">
            <Link href="/ekip" className="link-text">
              Екип и групи
            </Link>
          </p>
        </div>
      </section>

      {/* 6. „Нашите сгради“ on the page surface: one card per Сграда with its
          static map (the photos are in the hero) */}
      <section aria-labelledby="buildings-heading">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
          <div className={BAND_HEADER}>
            <h2 id="buildings-heading" className="section-heading">
              Нашите сгради
            </h2>
            <Link href="/kontakti" className="link-text">
              Контакти
            </Link>
          </div>
          <p className="mt-3 max-w-[65ch]">
            ДГ № 52 „Илинденче“ приема деца в две самостоятелни сгради в район
            „Илинден“.
          </p>

          <Reveal className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            {buildings.map((building, index) => (
              <article
                key={building.id}
                className="card-dvor reveal-item p-5 sm:p-7"
                style={{ "--reveal-i": index } as React.CSSProperties}
              >
                <BuildingMapFigure building={building} />

                <h3 className="mt-5 type-h3 font-bold text-foreground">
                  {building.label}
                </h3>
                <p className="type-meta text-muted-foreground">
                  {building.district}
                </p>
                {building.notes ? (
                  <p className="mt-3 max-w-[60ch]">{building.notes}</p>
                ) : null}

                <dl className={`${FACT_LIST_HALF} mt-6`}>
                  <dt className={FACT_TERM}>Адрес</dt>
                  <dd>{building.address}</dd>
                  <dt className={FACT_TERM}>Работно време</dt>
                  <dd className="tabular-nums">{building.workingHours}</dd>
                  <dt className={FACT_TERM}>Телефон</dt>
                  <dd>
                    <a href={toTelHref(building.phone)} className={CONTACT_LINK}>
                      <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                      {building.phone}
                    </a>
                  </dd>
                </dl>
              </article>
            ))}
          </Reveal>
        </div>
      </section>
    </div>
  );
}
