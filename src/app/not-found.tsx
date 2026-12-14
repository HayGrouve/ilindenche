import type { Metadata } from "next";
import Link from "next/link";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr";
import { toTelHref } from "@/components/pages/format-bg";
import {
  CONTACT_LINK,
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import { getSiteSettings } from "@/lib/content";

// Next already adds `<meta name="robots" content="noindex">` to every 404.
export const metadata: Metadata = {
  title: "Страницата не е намерена",
};

const WAYS_FORWARD = [
  { label: "Начало", href: "/" },
  { label: "Седмично меню", href: "/sedmichno-menyu" },
  { label: "Документи", href: "/dokumenti" },
  { label: "Събития", href: "/sabitiya" },
  { label: "Контакти", href: "/kontakti" },
  { label: "Карта на сайта", href: "/karta-na-sayta" },
] as const;

/**
 * Site-wide 404 (unknown URLs and every `notFound()` call). Rendered inside
 * the root layout, so the header, footer and Извънредно съобщение stay.
 */
export default function NotFound() {
  const settings = getSiteSettings();
  const buildings = [settings.building1, settings.building2];

  return (
    <div>
      <InnerPageBand>
        <PageHeader
          breadcrumbs={[{ label: "Страницата не е намерена" }]}
          title="Страницата не е намерена"
          lead="Възможно е адресът да е въведен неточно или страницата да е преместена при обновяването на сайта. Изберете откъде да продължите или ни се обадете."
        />
      </InnerPageBand>

      <div
        className={`${PAGE_CONTAINER} ${PAGE_BODY_GAP} grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8`}
      >
        <nav aria-labelledby="not-found-links-heading" className="card-dvor p-6 sm:p-7">
          <h2
            id="not-found-links-heading"
            className="type-h3 font-bold text-foreground"
          >
            Продължете към
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
            {WAYS_FORWARD.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="link-text">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <section
          aria-labelledby="not-found-phones-heading"
          className="card-dvor p-6 sm:p-7"
        >
          <h2
            id="not-found-phones-heading"
            className="type-h3 font-bold text-foreground"
          >
            Обадете се
          </h2>
          <ul className="mt-4 space-y-4">
            {buildings.map((building) => (
              <li key={building.id}>
                <p className="type-meta text-muted-foreground">
                  {building.label}
                </p>
                <a href={toTelHref(building.phone)} className={CONTACT_LINK}>
                  <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                  {building.phone}
                  <span className="sr-only"> – {building.label}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
