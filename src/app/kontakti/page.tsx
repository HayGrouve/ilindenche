import type { Metadata } from "next";
import Link from "next/link";
import {
  EnvelopeSimpleIcon,
  PhoneIcon,
} from "@phosphor-icons/react/dist/ssr";
import { BuildingMapCard } from "@/components/pages/BuildingMapCard";
import { CopyEmailButton } from "@/components/pages/CopyEmailButton";
import { toTelHref } from "@/components/pages/format-bg";
import {
  BAND_PADDING,
  BAND_PADDING_TOP,
  CONTACT_LINK,
  FACT_LIST,
  FACT_LIST_HALF,
  FACT_TERM,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import { getSiteSettings } from "@/lib/content";

export const metadata: Metadata = {
  title: "Контакти",
  description:
    "Адреси, телефони, официална електронна поща, работно и приемно време и карти на Сграда 1 и Сграда 2 на ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/kontakti",
  },
};

export default function KontaktiPage() {
  const settings = getSiteSettings();
  const buildings = [settings.building1, settings.building2];

  return (
    <div>
      {/* Header on the page: intro + general email and institutional ID */}
      <div className={`${PAGE_CONTAINER} pb-12 lg:pb-16`}>
        <PageHeader
          breadcrumbs={[{ label: "Контакти" }]}
          title="Контакти"
          lead={
            <>
              Свържете се директно по телефон или електронна поща с екипа на{" "}
              <strong className="font-bold">{settings.kindergartenName}</strong>.
              Работим в две сгради в район „Илинден“ всеки делничен ден от{" "}
              <span className="font-bold tabular-nums">07:00 до 19:00 ч.</span>
            </>
          }
        />

        <dl className={`${FACT_LIST} mt-8 sm:items-center`}>
          <dt className={FACT_TERM}>Електронна поща</dt>
          <dd className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href={`mailto:${settings.email}`} className={CONTACT_LINK}>
              <EnvelopeSimpleIcon className="size-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{settings.email}</span>
            </a>
            <CopyEmailButton email={settings.email} />
          </dd>
          <dt className={FACT_TERM}>ЕИК</dt>
          <dd className="tabular-nums">{settings.eik}</dd>
        </dl>
      </div>

      {/* The two buildings on a white band */}
      <section aria-labelledby="buildings-contacts-heading" className="bg-white">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
          <h2 id="buildings-contacts-heading" className="section-heading">
            Нашите две сгради
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-14 md:grid-cols-2 lg:mt-10">
            {buildings.map((building) => (
              <article key={building.id}>
                {/* Privacy-safe map (zero cookies on load) + map actions */}
                <BuildingMapCard building={building}>
                  <h3 className="mt-5 type-h3 font-bold text-foreground">
                    {building.label} – {building.district}
                  </h3>
                  {building.notes ? (
                    <p className="mt-3 max-w-[60ch]">{building.notes}</p>
                  ) : null}

                  <dl className={`${FACT_LIST_HALF} mt-6`}>
                    <dt className={FACT_TERM}>Адрес</dt>
                    <dd>{building.address}</dd>
                    <dt className={FACT_TERM}>Работно време</dt>
                    <dd className="tabular-nums">{building.workingHours}</dd>
                    {building.visitingHours ? (
                      <>
                        <dt className={FACT_TERM}>Приемно време</dt>
                        <dd className="tabular-nums">
                          {building.visitingHours}
                        </dd>
                      </>
                    ) : null}
                    <dt className={FACT_TERM}>Телефон</dt>
                    <dd>
                      <a href={toTelHref(building.phone)} className={CONTACT_LINK}>
                        <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                        {building.phone}
                      </a>
                    </dd>
                    <dt className={FACT_TERM}>Електронна поща</dt>
                    <dd>
                      <a href={`mailto:${building.email}`} className={CONTACT_LINK}>
                        <EnvelopeSimpleIcon
                          className="size-5 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">
                          {building.email}
                        </span>
                      </a>
                    </dd>
                  </dl>
                </BuildingMapCard>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Director & data protection officer, back on the page mint */}
      <section aria-labelledby="admin-contacts-heading">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING_TOP}`}>
          <h2
            id="admin-contacts-heading"
            className="section-heading border-b-2 border-foreground pb-5"
          >
            Ръководство и защита на личните данни
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-10 md:grid-cols-2">
            <div>
              <h3 className="type-h3 font-bold text-foreground">
                {settings.director.name}
              </h3>
              <p className="type-meta text-muted-foreground">
                {settings.director.title}
              </p>
              <dl className={`${FACT_LIST_HALF} mt-5`}>
                <dt className={FACT_TERM}>Приемно време</dt>
                <dd className="tabular-nums">
                  {settings.director.visitingHours}
                </dd>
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

            <div className="border-t border-border pt-10 md:border-t-0 md:pt-0">
              <h3 className="type-h3 font-bold text-foreground">
                {settings.dpo.name}
              </h3>
              <p className="type-meta text-muted-foreground">
                Защита на личните данни (GDPR)
              </p>
              <p className="mt-3 max-w-[60ch]">
                За въпроси и искания, свързани с обработването на лични данни или
                достъпността на сайта, можете да се свържете с нас по електронна
                поща или телефон.
              </p>
              <dl className={`${FACT_LIST_HALF} mt-5`}>
                <dt className={FACT_TERM}>Електронна поща</dt>
                <dd>
                  <a
                    href={`mailto:${settings.dpo.email}`}
                    className={CONTACT_LINK}
                  >
                    <EnvelopeSimpleIcon
                      className="size-5 shrink-0"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">
                      {settings.dpo.email}
                    </span>
                  </a>
                </dd>
                {settings.dpo.phone ? (
                  <>
                    <dt className={FACT_TERM}>Телефон</dt>
                    <dd>
                      <a
                        href={toTelHref(settings.dpo.phone)}
                        className={CONTACT_LINK}
                      >
                        <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                        {settings.dpo.phone}
                      </a>
                    </dd>
                  </>
                ) : null}
              </dl>
              <p className="mt-5">
                <Link href="/politika-za-lichni-danni" className="link-text">
                  Политика за лични данни
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
