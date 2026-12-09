import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr";
import { TodayMenuHomeCard } from "@/components/pages/TodayMenuHomeCard";
import {
  formatBgLongDate,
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

const CONTAINER = "mx-auto w-full max-w-6xl px-5 lg:px-8";
const BAND_PADDING = "py-16 lg:py-24";
const FACT_TERM = "type-meta text-muted-foreground";
const FACT_VALUE = "mt-1 type-h3 font-bold text-foreground";
const FACT_NOTE = "text-muted-foreground";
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
    // Full-bleed bands; each keeps its content in the shared container.
    // data-flush-footer: the last (white) band meets the footer directly.
    <div data-flush-footer>
      {/* 1. Hero: welcome text + yard photo, then three plain facts */}
      <section aria-labelledby="hero-heading">
        <div className={`${CONTAINER} pt-10 pb-14 lg:pt-14 lg:pb-24`}>
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <h1
                id="hero-heading"
                className="type-h1 font-extrabold text-foreground"
              >
                Добре дошли в {keepNumeroTogether(settings.shortName)}
              </h1>
              <p className="mt-6 max-w-[60ch] type-lead text-muted-foreground">
                Посрещаме Вашите деца от 1 до 7 години в две уютни сгради със
                самостоятелни озеленени дворове. Съчетаваме спокойна грижа,
                игри на открито и открито партньорство със семействата в звената{" "}
                <strong className="font-semibold text-foreground">Ясла</strong> и{" "}
                <strong className="font-semibold text-foreground">
                  Детска градина
                </strong>
                .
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

            {/* The source photo is only 628px wide: below lg the slot is
                capped and shallower so it is never upscaled into blur. */}
            <div className="lg:col-span-5">
              <div className="relative aspect-[2/1] w-full max-w-xl overflow-hidden rounded-md bg-secondary lg:aspect-[3/2] lg:max-w-none">
                <Image
                  src="/images/sgrada-2.jpg"
                  alt="Зеленият двор и сградата на Общинска детска градина № 52 „Илинденче“ – София"
                  fill
                  priority
                  sizes="(max-width: 1024px) min(100vw, 576px), 450px"
                  className="object-cover object-center"
                />
              </div>
            </div>
          </div>

          <dl className="mt-14 grid grid-cols-1 gap-x-12 gap-y-6 border-t border-border pt-7 sm:grid-cols-3 lg:mt-20">
            <div>
              <dt className={FACT_TERM}>Работно време</dt>
              <dd className={`${FACT_VALUE} tabular-nums`}>07:00 – 19:00 ч.</dd>
              <dd className={FACT_NOTE}>понеделник – петък</dd>
            </div>
            <div>
              <dt className={FACT_TERM}>Сгради</dt>
              <dd className={FACT_VALUE}>
                {settings.building1.label} и {settings.building2.label}
              </dd>
              <dd className={FACT_NOTE}>в район „Илинден“</dd>
            </div>
            <div>
              <dt className={FACT_TERM}>Групи</dt>
              <dd className={`${FACT_VALUE} tabular-nums`}>
                {groups.length} групи
              </dd>
              <dd className={FACT_NOTE}>Ясла и Детска градина</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 2. Most-used parent links: four plain link blocks on a warm band */}
      <section
        aria-labelledby="quick-actions-heading"
        className="bg-[var(--band-warm)]"
      >
        <div className={`${CONTAINER} ${BAND_PADDING}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h2 id="quick-actions-heading" className="section-heading">
              Най-търсено от родителите
            </h2>
            <Link href="/dokumenti" className="link-text">
              Всички документи
            </Link>
          </div>

          <ul className="mt-8 grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_ACTIONS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="group block h-full rounded-sm border-t border-foreground/20 pt-5 pb-7 lg:pb-0"
                >
                  <h3 className="type-h3 font-bold text-[var(--brand)] underline decoration-[1.5px] underline-offset-4 transition-colors group-hover:text-[var(--brand-deep)]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-muted-foreground">
                    {item.description}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. Latest Събития (left) + „Днес в чинията“ widget (right) */}
      <div
        className={`${CONTAINER} ${BAND_PADDING} grid grid-cols-1 items-start gap-x-12 gap-y-16 lg:grid-cols-12`}
      >
        <section aria-labelledby="latest-events-heading" className="lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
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
            <p className="mt-8 max-w-[60ch] border-t border-border pt-6 text-muted-foreground">
              Все още няма публикувани събития. Следете този раздел за предстоящи
              празници и инициативи в детската градина.
            </p>
          ) : (
            <ul className="mt-8 divide-y divide-border border-t border-border">
              {latestEvents.map((event) => (
                <li key={event.slug}>
                  <article className="group relative flex items-start gap-5 py-7">
                    {event.coverImage ? (
                      <div className="aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-md bg-secondary sm:w-40">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={event.coverImage}
                          alt={event.coverAlt ?? event.title}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}

                    <div className="min-w-0 flex-1">
                      <time
                        dateTime={event.date}
                        className="block type-meta text-muted-foreground tabular-nums"
                      >
                        {formatBgLongDate(event.date)}
                      </time>
                      <h3 className="mt-1.5 type-h3 font-bold text-foreground">
                        <Link
                          href={`/sabitiya/${event.slug}`}
                          className="rounded-sm decoration-[1.5px] underline-offset-4 transition-colors group-hover:text-[var(--brand)] group-hover:underline after:absolute after:inset-0"
                        >
                          {event.title}
                        </Link>
                      </h3>
                      <p className="mt-2 line-clamp-2 max-w-[65ch] text-muted-foreground">
                        {event.summary}
                      </p>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="lg:col-span-5">
          <TodayMenuHomeCard
            kindergartenMenu={resolvedKindergarten}
            nurseryMenu={resolvedNursery}
            initialTodayIso={initialTodayIso}
          />
        </div>
      </div>

      {/* 4. „Нашите сгради“ on a full-bleed white band */}
      <section aria-labelledby="buildings-heading" className="bg-white">
        <div className={`${CONTAINER} ${BAND_PADDING}`}>
          <h2 id="buildings-heading" className="section-heading">
            Нашите сгради
          </h2>
          <p className="mt-3 max-w-[65ch] text-muted-foreground">
            ДГ № 52 „Илинденче“ приема деца в две самостоятелни сгради в район
            „Илинден“.
          </p>

          <div className="mt-10 grid grid-cols-1 gap-x-12 gap-y-14 md:grid-cols-2">
            {buildings.map((building) => {
              const photo = BUILDING_PHOTOS[building.id];
              return (
                <article key={building.id}>
                  {/* Source photos are 628px wide and wide-format: keep the crop shallow */}
                  <div className="relative aspect-[16/7] w-full max-w-xl overflow-hidden rounded-md bg-secondary md:max-w-none">
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes="(max-width: 768px) min(100vw, 576px), 552px"
                      className="object-cover object-center"
                    />
                  </div>

                  <h3 className="mt-6 type-h3 font-bold text-foreground">
                    {building.label}
                  </h3>
                  <p className="text-muted-foreground">
                    {building.district}
                  </p>
                  {building.notes ? (
                    <p className="mt-3 max-w-[60ch] text-foreground">
                      {building.notes}
                    </p>
                  ) : null}

                  <dl className="mt-6 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-border pt-5 sm:grid-cols-[9rem_1fr]">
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
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
