import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr";
import { EventCard } from "@/components/editorial/EventCard";
import { BuildingMapFigure } from "@/components/pages/BuildingMapFigure";
import { TodayMenuHomeCard } from "@/components/pages/TodayMenuHomeCard";
import {
  getSofiaTodayInfo,
  keepNumeroTogether,
  toTelHref,
} from "@/components/pages/format-bg";
import {
  BAND_PADDING,
  CONTACT_LINK,
  FACT_LIST,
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

/** Link tiles next to the „Днес в чинията“ widget (which covers the menu). */
const LINK_TILES = [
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

/** One solid fill per tile, in order: green, strong mint, white. */
const TILE_FILLS = [
  "bg-brand text-white hover:bg-brand-hover focus-visible:outline-white focus-visible:outline-offset-[-7px]",
  "bg-mint-strong text-foreground hover:bg-mint-strong-hover",
  "border border-border bg-white text-foreground hover:bg-secondary",
] as const;

/** Term and value in the marigold facts strip (ink text only). */
const STRIP_TERM = "type-meta font-semibold text-foreground";
const STRIP_VALUE = "type-h3 font-bold text-foreground";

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
        className="overflow-x-clip bg-mint-strong"
      >
        <div
          className={`${PAGE_CONTAINER} grid grid-cols-1 items-center gap-x-12 gap-y-12 pt-10 pb-16 lg:grid-cols-12 lg:pt-16 lg:pb-20`}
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
                className="hero-rise absolute top-0 right-0 aspect-square w-[46%] rounded-md bg-brand-accent"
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
              <div className="hero-rise absolute bottom-0 left-0 aspect-[3/2] w-[62%] overflow-hidden rounded-md border-4 border-mint-strong bg-secondary">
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
      <div className="bg-brand-accent">
        <dl
          className={`${PAGE_CONTAINER} grid grid-cols-2 gap-x-8 gap-y-6 py-8 sm:grid-cols-3 sm:gap-x-12 sm:py-10 lg:py-12`}
        >
          <div>
            <dt className={STRIP_TERM}>Работно време</dt>
            <dd className={`${STRIP_VALUE} tabular-nums`}>07:00 – 19:00 ч.</dd>
            <dd className="text-foreground">понеделник – петък</dd>
          </div>
          <div>
            <dt className={STRIP_TERM}>Сгради</dt>
            <dd className={STRIP_VALUE}>
              {settings.building1.label} и {settings.building2.label}
            </dd>
            <dd className="text-foreground">в район „Илинден“</dd>
          </div>
          <div>
            <dt className={STRIP_TERM}>Групи</dt>
            <dd className={`${STRIP_VALUE} tabular-nums`}>
              {groups.length} групи
            </dd>
            <dd className="text-foreground">Ясла и Детска градина</dd>
          </div>
        </dl>
      </div>

      {/* 3. Most-used: today's menu widget (large cell) + three solid link tiles */}
      <section aria-labelledby="quick-actions-heading">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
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
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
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
              {latestEvents.map((event) => (
                <li key={event.slug}>
                  <EventCard event={event} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 5. „Нашите сгради“ on page mint: static maps (photos are in the hero) */}
      <section aria-labelledby="buildings-heading">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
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

                <dl className={`${FACT_LIST} mt-6`}>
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
