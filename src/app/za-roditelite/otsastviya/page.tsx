import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { PhoneIcon } from "@phosphor-icons/react/dist/ssr";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { toTelHref } from "@/components/pages/format-bg";
import {
  CONTACT_LINK,
  SideLinks,
  SidePanel,
} from "@/components/pages/page-parts";
import { CLOSURE_BUILDING_LABELS } from "@/components/pages/closures";
import { getSiteSettings, getStaticPageBySlug } from "@/lib/content";

const SLUG = "otsastviya";

/** Specialists whose role marks them as the medical staff contact. */
const MEDICAL_ROLE = /медицинск/iu;

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug(SLUG);
  return {
    title: page?.title ?? "Отсъствия и болест",
    description:
      page?.subtitle ??
      "Бланки за отсъствие по семейни причини и изисквания при връщане след отсъствие в ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-roditelite/otsastviya" },
    openGraph: pageOpenGraph({ path: "/za-roditelite/otsastviya" }),
  };
}

export default function OtsastviyaPage() {
  const page = getStaticPageBySlug(SLUG);
  if (!page) {
    notFound();
  }

  const settings = getSiteSettings();
  const buildings = [settings.building1, settings.building2];
  const medicalStaff = settings.specialists.filter((person) =>
    MEDICAL_ROLE.test(person.role)
  );

  const aside = (
    <>
      <SidePanel title="Телефони на сградите">
        <dl className="space-y-3">
          {buildings.map((building) => (
            <div key={building.id}>
              <dt className="type-meta text-muted-foreground">
                {building.label}
              </dt>
              <dd>
                <a href={toTelHref(building.phone)} className={CONTACT_LINK}>
                  <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                  {building.phone}
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </SidePanel>

      {medicalStaff.length > 0 ? (
        <SidePanel title="Медицинско лице">
          <ul className="space-y-3">
            {medicalStaff.map((person, index) => (
              <li key={`${person.name}-${index}`}>
                <p className="font-bold text-foreground">{person.name}</p>
                <p className="type-meta text-muted-foreground">
                  {person.role}
                  {person.building
                    ? ` · ${CLOSURE_BUILDING_LABELS[person.building]}`
                    : null}
                </p>
                {person.consultationHours ? (
                  <p className="tabular-nums">{person.consultationHours}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </SidePanel>
      ) : null}

      <SidePanel title="Свързани страници">
        <SideLinks
          items={[
            { label: "Бланки", href: "/dokumenti/blanki" },
            {
              label: "Документи при постъпване",
              href: "/za-roditelite/dokumenti-pri-postapvane",
            },
            {
              label: "Празничен календар",
              href: "/za-roditelite/praznichen-kalendar",
            },
          ]}
        />
      </SidePanel>
    </>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[
        { label: "За родителите", href: "/za-roditelite/priem" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      markdownBody={page.body}
      aside={aside}
    />
  );
}
