import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRightIcon,
  BowlFoodIcon,
  BuildingsIcon,
  CalendarBlankIcon,
  ClipboardTextIcon,
  ClockIcon,
  FileTextIcon,
  ImagesIcon,
  LeafIcon,
  MapPinIcon,
  PhoneCallIcon,
  SunIcon,
  TreeIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react/dist/ssr";
import { TodayMenuHomeCard } from "@/components/pages/TodayMenuHomeCard";
import {
  formatBgLongDate,
  getSofiaTodayInfo,
  toTelHref,
} from "@/components/pages/format-bg";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
    icon: BowlFoodIcon,
    accent: true,
  },
  {
    title: "Прием (ИСОДЗ / kg.sofia.bg)",
    description:
      "Стъпки за кандидатстване, записване и документи при постъпване.",
    href: "/za-roditelite/priem",
    icon: ClipboardTextIcon,
    accent: false,
  },
  {
    title: "Бланки за отсъствие",
    description:
      "Заявления за отсъствие по уважителни причини за Ясла и I–IV група.",
    href: "/dokumenti/blanki",
    icon: FileTextIcon,
    accent: false,
  },
  {
    title: "Контакти: Сграда 1 и Сграда 2",
    description:
      "Адреси, телефони, приемно време и карти за двете ни сгради в София.",
    href: "/kontakti",
    icon: MapPinIcon,
    accent: false,
  },
] as const;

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
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-6 sm:px-6 sm:py-10">
      {/* 1. Yard Photo Hero with Overlapping White Welcome Card */}
      <section aria-labelledby="hero-heading" className="relative">
        {/* Cropped Real Yard Photo Banner Frame (sgrada-2.jpg sunlit lawn & courtyard) */}
        <div className="relative min-h-[260px] overflow-hidden rounded-[24px] border border-[var(--brand)]/20 bg-[var(--brand-deep)] sm:min-h-[340px] sm:rounded-[28px]">
          <Image
            src="/images/sgrada-2.jpg"
            alt="Зеленият двор и сградата на Общинска детска градина № 52 „Илинденче“ – София"
            fill
            priority
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="object-cover object-center"
          />
          {/* Subtle top & bottom forest scrim so institutional pills and overlapping card stay crisp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0F3027]/65 via-[#0F3027]/15 to-[#0F3027]/50"
          />

          {/* Top high-contrast institutional highlights inside the yard frame */}
          <div className="relative z-10 flex flex-col justify-between gap-6 p-6 pb-24 sm:flex-row sm:items-start sm:p-9 sm:pb-28">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-deep)]/85 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
                <TreeIcon weight="bold" className="size-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                Зелени дворове в район „Илинден“
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-deep)]/85 px-3.5 py-1.5 text-xs font-semibold text-white tabular-nums backdrop-blur-xs">
                <ClockIcon weight="bold" className="size-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                07:00 – 19:00 ч. (пон. – пет.)
              </span>
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-deep)]/80 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-xs">
                <SunIcon weight="fill" className="size-4 text-[var(--brand-accent)]" aria-hidden="true" />
                {groups.length} групи · Ясла и Детска градина
              </span>
            </div>
          </div>
        </div>

        {/* Overlapping White Welcome Card (20px radius) */}
        <div className="relative z-10 mx-2 -mt-14 rounded-[var(--radius-card)] border border-border bg-white p-6 shadow-lg shadow-[var(--brand-deep)]/8 sm:mx-6 sm:-mt-20 sm:p-9">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3.5">
              <Badge
                variant="secondary"
                className="h-auto max-w-full rounded-2xl px-3 py-1.5 text-left text-xs leading-snug font-bold whitespace-normal text-[var(--brand)] sm:rounded-full sm:py-1"
              >
                <LeafIcon
                  weight="bold"
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{settings.municipality}</span>
              </Badge>
              <h1
                id="hero-heading"
                className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl"
              >
                Добре дошли в {settings.shortName}
              </h1>
              <p className="text-base leading-relaxed text-muted-foreground sm:text-[1.0625rem]">
                Посрещаме Вашите деца от 1 до 7 години в две уютни сгради със
                самостоятелни озеленени дворове. Съчетаваме спокойна грижа,
                игри на открито и открито партньорство със семействата в звената{" "}
                <strong className="font-semibold text-foreground">Ясла</strong> и{" "}
                <strong className="font-semibold text-foreground">
                  Детска градина
                </strong>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 lg:shrink-0">
              <Link href="/sedmichno-menyu" className="btn-pill">
                <BowlFoodIcon weight="bold" className="size-4" aria-hidden="true" />
                Седмично меню
              </Link>
              <Link href="/za-roditelite/priem" className="btn-pill-outline">
                Прием и документи
                <ArrowRightIcon weight="bold" className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Card Parent Quick-Action Strip */}
      <section aria-labelledby="quick-actions-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="quick-actions-heading"
            className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
          >
            Най-търсено от родителите
          </h2>
          <Link
            href="/dokumenti"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand)] hover:underline"
          >
            Всички документи
            <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group block h-full rounded-[var(--radius-card)]"
              >
                <Card
                  className={
                    item.accent
                      ? "flex h-full flex-col justify-between rounded-[var(--radius-card)] border border-transparent bg-[var(--brand-accent)] text-[#132E20] ring-0 transition-transform group-hover:-translate-y-0.5 group-hover:shadow-md group-hover:shadow-[var(--brand-deep)]/10"
                      : "flex h-full flex-col justify-between rounded-[var(--radius-card)] border border-border bg-white text-foreground ring-0 transition-all group-hover:-translate-y-0.5 group-hover:border-[var(--brand)] group-hover:shadow-md group-hover:shadow-[var(--brand-deep)]/6"
                  }
                >
                  <CardHeader className="pb-2">
                    <span
                      className={
                        item.accent
                          ? "mb-2 inline-grid size-11 place-items-center rounded-full bg-white/75 text-[#132E20]"
                          : "mb-2 inline-grid size-11 place-items-center rounded-full bg-secondary text-[var(--brand)]"
                      }
                    >
                      <Icon weight="bold" className="size-5" aria-hidden="true" />
                    </span>
                    <CardTitle
                      className={
                        item.accent
                          ? "text-base leading-snug font-bold text-[#132E20]"
                          : "text-base leading-snug font-bold text-foreground transition-colors group-hover:text-[var(--brand)]"
                      }
                    >
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pb-4">
                    <CardDescription
                      className={
                        item.accent
                          ? "text-sm leading-relaxed text-[#132E20]/90"
                          : "text-sm leading-relaxed text-muted-foreground"
                      }
                    >
                      {item.description}
                    </CardDescription>
                  </CardContent>
                  <CardFooter
                    className={
                      item.accent
                        ? "border-t border-[#132E20]/12 bg-transparent px-4 py-3"
                        : "border-t border-border/70 bg-[var(--brand-soft)]/50 px-4 py-3"
                    }
                  >
                    <span
                      className={
                        item.accent
                          ? "inline-flex items-center gap-1.5 text-sm font-bold text-[#132E20] group-hover:underline"
                          : "inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] group-hover:underline"
                      }
                    >
                      Отворете
                      <ArrowRightIcon
                        weight="bold"
                        className="size-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </CardFooter>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 3. Asymmetric Split: Latest Събития (left) + Compact „Днес в чинията“ Widget (right) */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <section
          aria-labelledby="latest-events-heading"
          className="space-y-4 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2
              id="latest-events-heading"
              className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              Последни събития
            </h2>
            <div className="flex items-center gap-4 text-sm font-semibold">
              <Link
                href="/galeriya"
                className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-[var(--brand)] hover:underline"
              >
                <ImagesIcon weight="bold" className="size-4" aria-hidden="true" />
                Галерия
              </Link>
              <Link
                href="/sabitiya"
                className="inline-flex items-center gap-1 text-[var(--brand)] hover:underline"
              >
                Всички събития
                <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {latestEvents.length === 0 ? (
            <div className="card-dvor p-6 text-sm text-muted-foreground">
              Все още няма публикувани събития. Следете този раздел за предстоящи
              празници и инициативи в детската градина.
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {latestEvents.map((event) => (
                <Link
                  key={event.slug}
                  href={`/sabitiya/${event.slug}`}
                  className="group block rounded-[var(--radius-card)]"
                >
                  <article className="card-dvor overflow-hidden p-5 shadow-xs transition-all group-hover:-translate-y-0.5 group-hover:border-[var(--brand)] group-hover:shadow-md group-hover:shadow-[var(--brand-deep)]/6 sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      {event.coverImage ? (
                        <div className="aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[14px] bg-secondary sm:w-44">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={event.coverImage}
                            alt={event.coverAlt ?? event.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-103"
                          />
                        </div>
                      ) : null}

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--brand)]">
                          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 tabular-nums">
                            <CalendarBlankIcon
                              weight="bold"
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            <time dateTime={event.date}>
                              {formatBgLongDate(event.date)}
                            </time>
                          </span>
                          {event.featured ? (
                            <Badge
                              variant="outline"
                              className="rounded-full border-[var(--brand)]/30 bg-[var(--brand-soft)] text-[11px] font-bold text-[var(--brand)]"
                            >
                              Акцент
                            </Badge>
                          ) : null}
                        </div>

                        <h3 className="text-lg leading-snug font-bold text-foreground transition-colors group-hover:text-[var(--brand)]">
                          {event.title}
                        </h3>

                        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                          {event.summary}
                        </p>

                        <span className="inline-flex items-center gap-1 pt-1 text-sm font-bold text-[var(--brand)] group-hover:underline">
                          Прочетете повече
                          <ArrowRightIcon
                            weight="bold"
                            className="size-3.5 transition-transform group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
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

      {/* 4. Two-Building Spotlight Cards („Нашите сгради“) */}
      <section aria-labelledby="buildings-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="buildings-heading"
              className="text-xl font-bold tracking-tight text-foreground sm:text-2xl"
            >
              Нашите сгради
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              ДГ № 52 „Илинденче“ приема деца в две самостоятелни сгради в район
              „Илинден“.
            </p>
          </div>
          <Link
            href="/kontakti"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--brand)] hover:underline"
          >
            Карти и всички контакти
            <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {buildings.map((building) => {
            const buildingGroupCount = groups.filter(
              (g) => g.building === building.id
            ).length;
            const photo = BUILDING_PHOTOS[building.id];
            return (
              <Card
                key={building.id}
                className="flex flex-col justify-between overflow-hidden rounded-[var(--radius-card)] border border-border bg-white pt-0 ring-0 shadow-xs"
              >
                <div className="relative aspect-[16/7] w-full overflow-hidden border-b border-border bg-[var(--brand-soft)]">
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 560px"
                    className="object-cover object-center"
                  />
                </div>

                <CardHeader className="pb-3">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      variant="secondary"
                      className="rounded-full px-3 py-1 text-xs font-bold text-[var(--brand)]"
                    >
                      <BuildingsIcon weight="bold" className="size-3.5" aria-hidden="true" />
                      {building.label}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground tabular-nums">
                      <UsersThreeIcon weight="bold" className="size-3.5 text-[var(--brand)]" aria-hidden="true" />
                      {buildingGroupCount} групи
                    </span>
                  </div>
                  <CardTitle className="text-xl font-bold text-foreground">
                    {building.label} · {building.district}
                  </CardTitle>
                  {building.notes ? (
                    <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                      {building.notes}
                    </CardDescription>
                  ) : null}
                </CardHeader>

                <CardContent className="space-y-3 pb-5">
                  <ul className="space-y-2.5 text-sm">
                    <li className="flex items-start gap-2.5">
                      <MapPinIcon
                        weight="bold"
                        className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                        aria-hidden="true"
                      />
                      <span className="font-medium text-foreground">
                        <span className="sr-only">Адрес: </span>
                        {building.address}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <ClockIcon
                        weight="bold"
                        className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                        aria-hidden="true"
                      />
                      <span className="text-muted-foreground tabular-nums">
                        Работно време:{" "}
                        <strong className="font-semibold text-foreground">
                          {building.workingHours}
                        </strong>
                      </span>
                    </li>
                  </ul>
                </CardContent>

                <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 bg-[var(--brand-soft)]/55 px-4 py-3.5">
                  <a
                    href={toTelHref(building.phone)}
                    className="btn-pill text-sm tabular-nums"
                  >
                    <PhoneCallIcon weight="bold" className="size-4" aria-hidden="true" />
                    {building.phone}
                  </a>
                  <Link
                    href="/kontakti"
                    className="inline-flex items-center gap-1 text-sm font-bold text-[var(--brand)] hover:underline"
                  >
                    Контакти и карта
                    <ArrowRightIcon weight="bold" className="size-3.5" aria-hidden="true" />
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
