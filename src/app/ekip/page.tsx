import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import {
  ClockIcon,
  EnvelopeSimpleIcon,
  MapPinIcon,
  PhoneIcon,
} from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { GroupDirectory } from "@/components/pages/GroupDirectory";
import { BUILDING_CHOICE_LABELS } from "@/components/shared/building-choices";
import { toTelHref } from "@/components/pages/format-bg";
import {
  BAND_PADDING,
  BAND_PADDING_TOP,
  CONTACT_LINK,
  InnerPageBand,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import { getAllGroups, getSiteSettings } from "@/lib/content";

export const metadata: Metadata = {
  title: "Екип и групи",
  description:
    "Ръководство, педагогически екип и всички 11 групи – 1 яслена и 10 градински – в Сграда 1 и Сграда 2 на ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/ekip",
  },
  openGraph: pageOpenGraph({ path: "/ekip" }),
};

/** Warm icon disc in front of each leadership fact. */
const FACT_DISC =
  "grid size-11 shrink-0 place-items-center rounded-full bg-tint-honey text-ink-honey";
const FACT_LABEL = "type-meta font-semibold text-muted-foreground";

export default function EkipPage() {
  const settings = getSiteSettings();
  const groups = getAllGroups();
  const specialists = settings.specialists;

  const nurseryCount = groups.filter((g) => g.ageUnit === "nursery").length;
  const kindergartenCount = groups.filter(
    (g) => g.ageUnit === "kindergarten"
  ).length;

  return (
    <div>
      <InnerPageBand>
        <PageHeader
          breadcrumbs={[{ label: "За нас" }, { label: "Екип и групи" }]}
          title="Екип и групи"
          lead={
            <>
              За децата в {settings.shortName} се грижи отдаден екип от учители,
              медицински сестри, помощник-възпитатели и специалисти в общо{" "}
              <strong className="font-bold">
                {groups.length} {groups.length === 1 ? "група" : "групи"}
              </strong>{" "}
              ({nurseryCount} {nurseryCount === 1 ? "яслена" : "яслени"} и{" "}
              {kindergartenCount}{" "}
              {kindergartenCount === 1 ? "градинска" : "градински"}),
              разпределени в <strong className="font-bold">Сграда 1</strong> и{" "}
              <strong className="font-bold">Сграда 2</strong>.
            </>
          }
        />
      </InnerPageBand>

      {/* Leadership & administration: one daylight card on a white band */}
      <section aria-labelledby="leadership-heading" className="bg-white">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
          <h2 id="leadership-heading" className="section-heading">
            {specialists.length > 0 ? "Ръководство" : "Ръководство и администрация"}
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 rounded-2xl border border-border bg-brand-soft p-6 shadow-soft sm:p-8 md:grid-cols-2 lg:p-10">
            <div>
              <h3 className="type-h3 font-bold text-foreground">
                {settings.director.name}
              </h3>
              <p className="type-meta text-muted-foreground">
                {settings.director.title}
              </p>
              <p className="mt-4 max-w-[60ch]">
                Кабинетът на директора и деловодството на детската градина се
                намират в{" "}
                <strong className="font-bold">{settings.building1.label}</strong>
                . При въпроси относно приема, организацията на групите и
                ежедневието на Вашето дете можете да се свържете с нас в
                приемното време или по телефон.
              </p>
            </div>

            <dl className="grid content-start gap-y-5 border-t border-border pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-10">
              <div className="flex items-start gap-4">
                <span aria-hidden="true" className={FACT_DISC}>
                  <ClockIcon className="size-6" />
                </span>
                <div className="min-w-0">
                  <dt className={FACT_LABEL}>Приемно време</dt>
                  <dd className="font-bold text-foreground tabular-nums">
                    {settings.director.visitingHours}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span aria-hidden="true" className={FACT_DISC}>
                  <MapPinIcon className="size-6" />
                </span>
                <div className="min-w-0">
                  <dt className={FACT_LABEL}>Адрес</dt>
                  <dd className="text-foreground">
                    {settings.building1.address}
                  </dd>
                </div>
              </div>
              {settings.director.phone ? (
                <div className="flex items-start gap-4">
                  <span aria-hidden="true" className={FACT_DISC}>
                    <PhoneIcon className="size-6" />
                  </span>
                  <div className="min-w-0">
                    <dt className={FACT_LABEL}>Телефон</dt>
                    <dd>
                      <a
                        href={toTelHref(settings.director.phone)}
                        className={CONTACT_LINK}
                      >
                        {settings.director.phone}
                      </a>
                    </dd>
                  </div>
                </div>
              ) : null}
              <div className="flex items-start gap-4">
                <span aria-hidden="true" className={FACT_DISC}>
                  <EnvelopeSimpleIcon className="size-6" />
                </span>
                <div className="min-w-0">
                  <dt className={FACT_LABEL}>Електронна поща</dt>
                  <dd>
                    <a
                      href={`mailto:${settings.email}`}
                      className={CONTACT_LINK}
                    >
                      <span className="min-w-0 break-words">
                        {settings.email}
                      </span>
                    </a>
                  </dd>
                </div>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Specialists & administrative staff from site settings; the whole
          section is left out while the list is empty */}
      {specialists.length > 0 ? (
        <section aria-labelledby="specialists-heading">
          <div className={`${PAGE_CONTAINER} ${BAND_PADDING_TOP}`}>
            <h2 id="specialists-heading" className="section-heading">
              Специалисти и администрация
            </h2>
            <p className="mt-3 max-w-[65ch]">
              С какво помагат логопедът, психологът и ресурсният учител и кога
              можете да се консултирате с тях, вижте на страница{" "}
              <Link href="/za-roditelite/eplr" className="link-text">
                Екип за подкрепа за личностно развитие
              </Link>
              .
            </p>
            <ul className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3 lg:gap-6">
              {specialists.map((person, index) => (
                <li
                  key={`${person.name}-${index}`}
                  className="card-dvor p-5 sm:p-6"
                >
                  <p className="type-lead font-bold text-foreground">
                    {person.name}
                  </p>
                  <p className="type-meta text-muted-foreground">
                    {person.role}
                  </p>
                  {person.building ||
                  person.consultationHours ||
                  person.phone ? (
                    <dl className="mt-4 space-y-2 border-t border-border pt-4">
                      {person.building ? (
                        <div>
                          <dt className={FACT_LABEL}>Сграда</dt>
                          <dd>{BUILDING_CHOICE_LABELS[person.building]}</dd>
                        </div>
                      ) : null}
                      {person.consultationHours ? (
                        <div>
                          <dt className={FACT_LABEL}>Консултации</dt>
                          <dd className="tabular-nums">
                            {person.consultationHours}
                          </dd>
                        </div>
                      ) : null}
                      {person.phone ? (
                        <div>
                          <dt className={FACT_LABEL}>Телефон</dt>
                          <dd>
                            <a
                              href={toTelHref(person.phone)}
                              className={CONTACT_LINK}
                            >
                              {person.phone}
                            </a>
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* All groups, one block per building, on the page daylight */}
      <div className={`${PAGE_CONTAINER} ${BAND_PADDING_TOP}`}>
        <GroupDirectory
          groups={groups}
          buildingAddresses={{
            "building-1": settings.building1.address,
            "building-2": settings.building2.address,
          }}
        />
      </div>
    </div>
  );
}
