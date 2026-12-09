import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr";
import { TodayMenuHomeCard } from "@/components/pages/TodayMenuHomeCard";
import {
  formatBgLongDate,
  getBgDateParts,
  getSofiaTodayInfo,
  keepNumeroTogether,
  toTelHref,
} from "@/components/pages/format-bg";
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

const QUICK_ACTIONS = [
  {
    title: "Седмично меню",
    description:
      "Дневно и седмично меню с алергени за звената Детска градина и Ясла.",
    href: "/sedmichno-menyu",
  },
  {
    title: "Прием (ИСОДЗ / kg.sofia.bg)",
    description:
      "Стъпки за кандидатстване, записване и документи при постъпване.",
    href: "/za-roditelite/priem",
  },
  {
    title: "Бланки за отсъствие",
    description:
      "Заявления за отсъствие по уважителни причини за Ясла и I–IV група.",
    href: "/dokumenti/blanki",
  },
  {
    title: "Контакти: Сграда 1 и Сграда 2",
    description:
      "Адреси, телефони, приемно време и карти за двете ни сгради в София.",
    href: "/kontakti",
  },
] as const;

/** Static OpenStreetMap previews, 800×450 (same files as the contacts page). */
const BUILDING_MAPS: Readonly<Record<BuildingId, string>> = {
  "building-1": "/images/map-sgrada-1.png",
  "building-2": "/images/map-sgrada-2.png",
};

/** The weekly menu is covered by the „Днес в чинията“ widget next to the tiles. */
const LINK_TILES = QUICK_ACTIONS.filter(
  (item) => item.href !== "/sedmichno-menyu"
);

/** One solid fill per tile, in order: green, strong mint, white. */
const TILE_FILLS = [
  "bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)] focus-visible:outline-white focus-visible:outline-offset-[-7px]",
  "bg-[var(--mint-strong)] text-foreground hover:bg-[var(--mint-strong-hover)]",
  "border border-border bg-white text-foreground hover:bg-secondary",
] as const;

const CONTAINER = "mx-auto w-full max-w-6xl px-5 lg:px-8";
const BAND_PADDING = "py-16 lg:py-24";
const FACT_TERM = "type-meta font-semibold text-foreground";
const FACT_VALUE = "type-h3 font-bold text-foreground";
const BUILDING_TERM = "type-meta text-muted-foreground sm:pt-0.5";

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

  return (
    // Full-bleed solid bands; each keeps its content in the shared container.
    // data-flush-footer: the last (mint) band meets the forest footer directly.
    <div data-flush-footer>
      {/* 1. Hero on strong mint: welcome + two-photo composition */}
      <section
        aria-labelledby="hero-heading"
        className="overflow-x-clip bg-[var(--mint-strong)]"
      >
        <div
          className={`${CONTAINER} grid grid-cols-1 items-center gap-x-12 gap-y-12 pt-10 pb-16 lg:grid-cols-12 lg:pt-16 lg:pb-20`}
        >
          <div className="lg:col-span-6">
            <h1
              id="hero-heading"
              className="type-display font-extrabold text-foreground"
            >
              Добре дошли в {keepNumeroTogether(settings.shortName)}
            </h1>
            <p className="mt-6 max-w-[58ch] type-lead text-foreground">
              Посрещаме Вашите деца от 1 до 7 години в две уютни сгради със
              самостоятелни озеленени дворове. Съчетаваме спокойна грижа,
              игри на открито и открито партньорство със семействата в звената{" "}
              <strong className="font-bold">Ясла</strong> и{" "}
              <strong className="font-bold">Детска градина</strong>.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/sedmichno-menyu" className="btn-pill">
                Седмично меню
              </Link>
              <Link href="/za-roditelite/priem" className="btn-pill-outline">
                Прием и документи
              </Link>
            </div>
          </div>

          {/* Both building photos are 628px wide, so each frame stays under
              ~370 CSS px. A solid marigold block sits behind the upper frame. */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto aspect-[5/4] w-full max-w-lg lg:mr-0">
              <div
                aria-hidden="true"
                className="hero-rise absolute top-0 right-0 aspect-square w-[46%] rounded-md bg-[var(--brand-accent)]"
              />
              <div className="hero-rise absolute top-[5%] right-[5%] aspect-[4/3] w-[68%] overflow-hidden rounded-md bg-secondary">
                <Image
                  src={BUILDING_PHOTOS["building-2"].src}
                  alt={BUILDING_PHOTOS["building-2"].alt}
                  fill
                  priority
                  sizes="(max-width: 560px) 68vw, 360px"
                  className="object-cover object-center"
                />
              </div>
              <div className="hero-rise absolute bottom-0 left-0 aspect-[3/2] w-[62%] overflow-hidden rounded-md border-4 border-[var(--mint-strong)] bg-secondary">
                <Image
                  src={BUILDING_PHOTOS["building-1"].src}
                  alt={BUILDING_PHOTOS["building-1"].alt}
                  fill
                  priority
                  sizes="(max-width: 560px) 62vw, 330px"
                  className="object-cover object-[78%_50%]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Facts on a compact solid marigold strip (ink text only) */}
      <div className="bg-[var(--brand-accent)]">
        <dl
          className={`${CONTAINER} grid grid-cols-2 gap-x-8 gap-y-6 py-8 sm:grid-cols-3 sm:gap-x-12 sm:py-10 lg:py-12`}
        >
          <div>
            <dt className={FACT_TERM}>Работно време</dt>
            <dd className={`${FACT_VALUE} tabular-nums`}>07:00 – 19:00 ч.</dd>
            <dd className="text-foreground">понеделник – петък</dd>
          </div>
          <div>
            <dt className={FACT_TERM}>Сгради</dt>
            <dd className={FACT_VALUE}>
              {settings.building1.label} и {settings.building2.label}
            </dd>
            <dd className="text-foreground">в район „Илинден“</dd>
          </div>
          <div>
            <dt className={FACT_TERM}>Групи</dt>
            <dd className={`${FACT_VALUE} tabular-nums`}>
              {groups.length} групи
            </dd>
            <dd className="text-foreground">Ясла и Детска градина</dd>
          </div>
        </dl>
      </div>

      {/* 3. Most-used: today's menu widget (large cell) + three solid link tiles */}
      <section aria-labelledby="quick-actions-heading">
        <div className={`${CONTAINER} ${BAND_PADDING}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="quick-actions-heading" className="section-heading">
              Най-търсено от родителите
            </h2>
            <Link href="/dokumenti" className="link-text">
              Всички документи
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-7">
              <TodayMenuHomeCard
                kindergartenMenu={resolvedKindergarten}
                nurseryMenu={resolvedNursery}
                initialTodayIso={initialTodayIso}
              />
            </div>

            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1 lg:gap-6">
              {LINK_TILES.map((item, index) => (
                <li key={item.href} className="flex">
                  <Link
                    href={item.href}
                    className={`flex w-full flex-col justify-end gap-2 rounded-md p-6 transition-colors lg:p-7 ${TILE_FILLS[index % TILE_FILLS.length]}`}
                  >
                    <h3 className="type-h3 font-bold">{item.title}</h3>
                    <p>{item.description}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. Latest Събития on a white band: typographic date + title + summary */}
      <section aria-labelledby="latest-events-heading" className="bg-white">
        <div className={`${CONTAINER} ${BAND_PADDING}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b-2 border-foreground pb-5">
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
            <ul className="divide-y divide-border">
              {latestEvents.map((event) => {
                const dateParts = getBgDateParts(event.date);
                return (
                  <li key={event.slug}>
                    <article className="group relative grid grid-cols-[4.5rem_1fr] items-start gap-x-5 py-8 sm:grid-cols-[8.5rem_1fr_auto] sm:gap-x-8 lg:py-10">
                      <time
                        dateTime={event.date}
                        className="block text-foreground tabular-nums"
                      >
                        <span className="sr-only">
                          {formatBgLongDate(event.date)}
                        </span>
                        {dateParts ? (
                          <span aria-hidden="true" className="block">
                            <span className="block type-h1 leading-none font-extrabold text-[var(--brand)]">
                              {dateParts.day}
                            </span>
                            <span className="mt-1.5 block type-meta leading-snug font-semibold">
                              {dateParts.monthName}{" "}
                              <span className="block sm:inline">
                                {dateParts.year}
                              </span>
                            </span>
                          </span>
                        ) : null}
                      </time>

                      <div className="min-w-0">
                        <h3 className="type-lead font-bold text-foreground sm:type-h3">
                          <Link
                            href={`/sabitiya/${event.slug}`}
                            className="rounded-sm decoration-[1.5px] underline-offset-4 transition-colors group-hover:text-[var(--brand)] group-hover:underline after:absolute after:inset-0"
                          >
                            {event.title}
                          </Link>
                        </h3>
                        <p className="mt-2 line-clamp-2 max-w-[68ch] text-foreground">
                          {event.summary}
                        </p>
                      </div>

                      {event.coverImage ? (
                        <div className="hidden aspect-[4/3] w-50 shrink-0 overflow-hidden rounded-md bg-secondary sm:block">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={event.coverImage}
                            alt={event.coverAlt ?? event.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* 5. „Нашите сгради“ on page mint: static maps (photos are in the hero) */}
      <section aria-labelledby="buildings-heading">
        <div className={`${CONTAINER} ${BAND_PADDING}`}>
          <h2 id="buildings-heading" className="section-heading">
            Нашите сгради
          </h2>
          <p className="mt-3 max-w-[65ch]">
            ДГ № 52 „Илинденче“ приема деца в две самостоятелни сгради в район
            „Илинден“.
          </p>

          <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-14 md:grid-cols-2">
            {buildings.map((building) => (
              <article key={building.id}>
                {/* 800×450 source: capped below md so it is never upscaled */}
                <figure className="max-w-xl md:max-w-none">
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md border border-border bg-secondary">
                    <Image
                      src={BUILDING_MAPS[building.id]}
                      alt={`Карта на местоположението на ${building.label} – ${building.address}`}
                      fill
                      sizes="(max-width: 768px) min(100vw, 576px), 552px"
                      className="object-cover object-center"
                    />
                  </div>
                  <figcaption className="mt-1.5 type-meta text-muted-foreground">
                    <a
                      href="https://www.openstreetmap.org/copyright"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-sm underline decoration-1 underline-offset-2 hover:text-foreground"
                    >
                      © OpenStreetMap
                      <span className="sr-only"> (отваря се в нов прозорец)</span>
                    </a>
                  </figcaption>
                </figure>

                <h3 className="mt-5 type-h3 font-bold text-foreground">
                  {building.label}
                </h3>
                <p className="type-meta text-muted-foreground">
                  {building.district}
                </p>
                {building.notes ? (
                  <p className="mt-3 max-w-[60ch]">{building.notes}</p>
                ) : null}

                <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-[9rem_1fr]">
                  <dt className={BUILDING_TERM}>Адрес</dt>
                  <dd>{building.address}</dd>
                  <dt className={BUILDING_TERM}>Работно време</dt>
                  <dd className="tabular-nums">{building.workingHours}</dd>
                  <dt className={BUILDING_TERM}>Телефон</dt>
                  <dd>
                    <a
                      href={toTelHref(building.phone)}
                      className="inline-flex items-center gap-2 font-bold text-[var(--brand)] tabular-nums underline decoration-[1.5px] underline-offset-4 transition-colors hover:text-[var(--brand-deep)]"
                    >
                      <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                      {building.phone}
                    </a>
                  </dd>
                </dl>

                <p className="mt-6">
                  <Link href="/kontakti" className="link-text">
                    Контакти и карта
                  </Link>
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
