import Link from "next/link";
import {
  ArrowRightIcon,
  BowlFoodIcon,
  BuildingsIcon,
  FileTextIcon,
  MapPinIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const QUICK_ACTIONS = [
  {
    title: "Седмично меню",
    description: "Актуалното меню за звено Ясла и звено Детска градина.",
    href: "/sedmichno-menyu",
    icon: BowlFoodIcon,
    accent: true,
  },
  {
    title: "Прием (kg.sofia.bg)",
    description: "Информация и документи за кандидатстване и постъпване.",
    href: "/za-roditelite/priem",
    icon: BuildingsIcon,
    accent: false,
  },
  {
    title: "Документи и бланки",
    description: "Заявления, правилници, бюджет, отчети и Обществен съвет.",
    href: "/dokumenti",
    icon: FileTextIcon,
    accent: false,
  },
  {
    title: "Сграда 1 и Сграда 2",
    description: "Адреси, телефони и работно време на двете сгради в София.",
    href: "/kontakti",
    icon: MapPinIcon,
    accent: false,
  },
] as const;

/**
 * Clean Wave 1A shell preview homepage.
 * Wave 2A will replace this file with the full CMS-driven homepage.
 */
export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6 sm:py-12">
      <section className="card-dvor p-6 shadow-xs sm:p-10">
        <div className="flex max-w-2xl flex-col gap-4">
          <Badge variant="secondary" className="w-fit rounded-full px-3 py-1">
            ДГ № 52 „Илинденче“ · ж.к. Света Троица, София
          </Badge>
          <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
            Добре дошли в ДГ № 52 „Илинденче“
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            Общинска детска градина с две сгради в район „Илинден“ за деца от 1
            до 7 години в звената Ясла и Детска градина. Работим всеки делничен
            ден от 07:00 до 19:00 ч.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link href="/sedmichno-menyu" className="btn-pill">
              <BowlFoodIcon weight="bold" className="size-4" aria-hidden="true" />
              Вижте седмичното меню
            </Link>
            <Link href="/za-nas/koi-sme-nie" className="btn-pill-outline">
              Запознайте се с нас
              <ArrowRightIcon
                weight="bold"
                className="size-4"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="quick-actions-heading" className="flex flex-col gap-4">
        <h2 id="quick-actions-heading" className="text-xl font-bold text-foreground">
          Бързи връзки за родители
        </h2>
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
                      ? "h-full border-transparent bg-[var(--brand-accent)] text-foreground ring-0 transition-transform group-hover:-translate-y-0.5"
                      : "h-full border border-border bg-white ring-0 transition-all group-hover:-translate-y-0.5 group-hover:border-[var(--brand)]"
                  }
                >
                  <CardHeader>
                    <span
                      className={
                        item.accent
                          ? "mb-2 inline-grid size-10 place-items-center rounded-full bg-white/60 text-foreground"
                          : "mb-2 inline-grid size-10 place-items-center rounded-full bg-secondary text-[var(--brand)]"
                      }
                    >
                      <Icon weight="bold" className="size-5" aria-hidden="true" />
                    </span>
                    <CardTitle className="text-base font-bold">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription
                      className={
                        item.accent
                          ? "text-sm text-foreground/85"
                          : "text-sm text-muted-foreground"
                      }
                    >
                      {item.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
