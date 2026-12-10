import type { Metadata } from "next";
import {
  EnvelopeSimpleIcon,
  PhoneIcon,
} from "@phosphor-icons/react/dist/ssr";
import { GroupDirectory } from "@/components/pages/GroupDirectory";
import { toTelHref } from "@/components/pages/format-bg";
import {
  BAND_PADDING,
  BAND_PADDING_TOP,
  CONTACT_LINK,
  FACT_LIST_HALF,
  FACT_TERM,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import { getAllGroups, getSiteSettings } from "@/lib/content";

export const metadata: Metadata = {
  title: "Екип и групи",
  description:
    "Ръководство, педагогически екип и всички 11 групи в звената Ясла и Детска градина в Сграда 1 и Сграда 2 на ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/ekip",
  },
};

export default function EkipPage() {
  const settings = getSiteSettings();
  const groups = getAllGroups();

  const nurseryCount = groups.filter((g) => g.ageUnit === "nursery").length;
  const kindergartenCount = groups.filter(
    (g) => g.ageUnit === "kindergarten"
  ).length;

  return (
    <div>
      <div className={`${PAGE_CONTAINER} pb-12 lg:pb-16`}>
        <PageHeader
          breadcrumbs={[{ label: "Екип и групи" }]}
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
      </div>

      {/* Leadership & administration on a white band */}
      <section aria-labelledby="leadership-heading" className="bg-white">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
          <h2 id="leadership-heading" className="section-heading">
            Ръководство и администрация
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
            <div>
              <h3 className="type-h3 font-bold text-foreground">
                {settings.director.name}
              </h3>
              <p className="type-meta text-muted-foreground">
                {settings.director.title}
              </p>
              <p className="mt-3 max-w-[60ch]">
                Кабинетът на директора и деловодството на детската градина се
                намират в{" "}
                <strong className="font-bold">{settings.building1.label}</strong>
                . При въпроси относно приема, организацията на групите и
                ежедневието на Вашето дете можете да се свържете с нас в
                приемното време или по телефон.
              </p>
            </div>

            <dl className={`${FACT_LIST_HALF} content-start`}>
              <dt className={FACT_TERM}>Приемно време</dt>
              <dd className="tabular-nums">{settings.director.visitingHours}</dd>
              <dt className={FACT_TERM}>Адрес</dt>
              <dd>{settings.building1.address}</dd>
              {settings.director.phone ? (
                <>
                  <dt className={FACT_TERM}>Телефон</dt>
                  <dd>
                    <a
                      href={toTelHref(settings.director.phone)}
                      className={CONTACT_LINK}
                    >
                      <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                      {settings.director.phone}
                    </a>
                  </dd>
                </>
              ) : null}
              <dt className={FACT_TERM}>Електронна поща</dt>
              <dd>
                <a href={`mailto:${settings.email}`} className={CONTACT_LINK}>
                  <EnvelopeSimpleIcon
                    className="size-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 break-words">{settings.email}</span>
                </a>
              </dd>
            </dl>
          </div>
        </div>
      </section>

      {/* All groups, one column per building */}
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
