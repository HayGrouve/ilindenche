import type { Metadata } from "next";
import { PreschoolJsonLd } from "@/components/seo/JsonLd";
import { pageOpenGraph } from "@/lib/seo";
import Link from "next/link";
import {
  EnvelopeSimpleIcon,
  IdentificationCardIcon,
  PhoneIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import { Reveal } from "@/components/home/Reveal";
import { BuildingMapCard } from "@/components/pages/BuildingMapCard";
import { CopyEmailButton } from "@/components/pages/CopyEmailButton";
import { PhoneLinkedText } from "@/components/pages/PhoneLinkedText";
import { toTelHref } from "@/components/pages/format-bg";
import {
  BAND_PADDING,
  BAND_PADDING_TOP,
  CONTACT_LINK,
  DL_ICON,
  DL_ICON_GROUP,
  FACT_LIST_HALF,
  FACT_TERM,
  InnerPageBand,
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
  openGraph: pageOpenGraph({ path: "/kontakti" }),
};

/** Warm icon disc in front of a contact block. */
const ICON_DISC =
  "grid size-11 shrink-0 place-items-center rounded-full bg-tint-honey text-ink-honey";
const DISC_LABEL = "type-meta font-semibold text-muted-foreground";

/** Below `md` the phone leads each building card; from `md` it keeps its
    place after the hours. One of the two copies is always display:none. */
const PHONE_FIRST_MOBILE = "md:hidden";
const PHONE_IN_PLACE_DESKTOP = "max-md:hidden";

export default function KontaktiPage() {
  const settings = getSiteSettings();
  const buildings = [settings.building1, settings.building2];

  return (
    <div>
      <PreschoolJsonLd />
      {/* Sunlit header band: intro + the general email and institutional ID */}
      <InnerPageBand>
        <PageHeader
          breadcrumbs={[{ label: "Контакти" }]}
          title="Контакти"
          lead={
            <>
              Свържете се директно по телефон или електронна поща с екипа на{" "}
              <strong className="font-bold">{settings.kindergartenName}</strong>.
              Работим в две сгради в район „Илинден“. Работно време:{" "}
              <span className="font-bold tabular-nums">
                {settings.workingHours}
              </span>
            </>
          }
        >
          {/* Phones: the main action, first on small screens */}
          <ul
            aria-label="Телефони на сградите"
            className="mt-6 flex flex-col gap-3 md:hidden"
          >
            {buildings.map((building) => (
              <li key={building.id}>
                <a
                  href={toTelHref(building.phone)}
                  className="btn-pill w-full"
                >
                  <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                  Обадете се – {building.label}
                </a>
              </li>
            ))}
          </ul>

          <dl className="mt-8 flex flex-col gap-5 rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6 lg:w-fit lg:flex-row lg:items-center lg:gap-10">
            <div className={`${DL_ICON_GROUP} min-w-0`}>
              <dt className={DISC_LABEL}>
                <span aria-hidden="true" className={`${ICON_DISC} ${DL_ICON}`}>
                  <EnvelopeSimpleIcon className="size-6" />
                </span>
                Обща електронна поща
              </dt>
              <dd className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-3">
                <a href={`mailto:${settings.email}`} className={CONTACT_LINK}>
                  <span className="min-w-0 break-words">{settings.email}</span>
                </a>
                <CopyEmailButton email={settings.email} />
              </dd>
            </div>
            <div className={`${DL_ICON_GROUP} border-t border-border pt-5 max-md:hidden lg:border-t-0 lg:border-l lg:pt-0 lg:pl-25`}>
              <dt className={DISC_LABEL}>
                <span aria-hidden="true" className={`${ICON_DISC} ${DL_ICON}`}>
                  <IdentificationCardIcon className="size-6" />
                </span>
                ЕИК
              </dt>
              <dd className="font-bold text-foreground tabular-nums">
                {settings.eik}
              </dd>
            </div>
          </dl>
        </PageHeader>
      </InnerPageBand>

      {/* The two buildings as courtyard cards on a white band */}
      <section aria-labelledby="buildings-contacts-heading" className="bg-white">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING}`}>
          <h2 id="buildings-contacts-heading" className="section-heading">
            Нашите две сгради
          </h2>

          <Reveal className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-10 lg:gap-8">
            {buildings.map((building, index) => (
              <article
                key={building.id}
                className="card-dvor reveal-item p-5 sm:p-7"
                style={{ "--reveal-i": index } as React.CSSProperties}
              >
                {/* Privacy-safe map (zero cookies on load) + map actions */}
                <BuildingMapCard building={building} priority={index === 0}>
                  <h3 className="mt-5 type-h3 font-bold text-foreground">
                    {building.label}
                  </h3>
                  <p className="type-meta text-muted-foreground">
                    {building.district}
                  </p>
                  {building.notes ? (
                    <p className="mt-3 max-w-[60ch]">{building.notes}</p>
                  ) : null}

                  <dl className={`${FACT_LIST_HALF} mt-6`}>
                    <dt className={`${FACT_TERM} ${PHONE_FIRST_MOBILE}`}>
                      Телефон
                    </dt>
                    <dd className={PHONE_FIRST_MOBILE}>
                      <a href={toTelHref(building.phone)} className={CONTACT_LINK}>
                        <PhoneIcon className="size-5 shrink-0" aria-hidden="true" />
                        {building.phone}
                      </a>
                    </dd>
                    <dt className={FACT_TERM}>Адрес</dt>
                    <dd>{building.address}</dd>
                    <dt className={FACT_TERM}>Работно време</dt>
                    <dd className="tabular-nums">{building.workingHours}</dd>
                    {building.visitingHours ? (
                      <>
                        <dt className={FACT_TERM}>Приемно време</dt>
                        <dd className="tabular-nums">
                          <PhoneLinkedText text={building.visitingHours} />
                        </dd>
                      </>
                    ) : null}
                    <dt className={`${FACT_TERM} ${PHONE_IN_PLACE_DESKTOP}`}>
                      Телефон
                    </dt>
                    <dd className={PHONE_IN_PLACE_DESKTOP}>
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
          </Reveal>
        </div>
      </section>

      {/* Director & data protection officer, side by side on the page daylight */}
      <section aria-labelledby="admin-contacts-heading">
        <div className={`${PAGE_CONTAINER} ${BAND_PADDING_TOP}`}>
          <h2 id="admin-contacts-heading" className="section-heading">
            Ръководство и защита на личните данни
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:mt-10 lg:gap-8">
            <section
              aria-labelledby="director-contact-heading"
              className="card-dvor p-6 sm:p-7"
            >
              <div className="flex items-start gap-4">
                <span aria-hidden="true" className={ICON_DISC}>
                  <UserCircleIcon className="size-6" />
                </span>
                <div className="min-w-0">
                  <h3
                    id="director-contact-heading"
                    className="type-h3 font-bold text-foreground"
                  >
                    {settings.director.name}
                  </h3>
                  <p className="type-meta text-muted-foreground">
                    {settings.director.title}
                  </p>
                </div>
              </div>
              <dl className={`${FACT_LIST_HALF} mt-6 border-t border-border pt-6`}>
                <dt className={FACT_TERM}>Приемно време</dt>
                <dd className="tabular-nums">
                  <PhoneLinkedText text={settings.director.visitingHours} />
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
            </section>

            <section
              aria-labelledby="dpo-contact-heading"
              className="card-dvor p-6 sm:p-7"
            >
              <div className="flex items-start gap-4">
                <span aria-hidden="true" className={ICON_DISC}>
                  <ShieldCheckIcon className="size-6" />
                </span>
                <div className="min-w-0">
                  <h3
                    id="dpo-contact-heading"
                    className="type-h3 font-bold text-foreground"
                  >
                    {settings.dpo.name}
                  </h3>
                  <p className="type-meta text-muted-foreground">
                    Защита на личните данни (GDPR)
                  </p>
                </div>
              </div>
              <p className="mt-6 max-w-[60ch] border-t border-border pt-6">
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
            </section>
          </div>

          {/* ЕИК: in the header from `md`, here at the end on small screens */}
          <dl className="mt-6 rounded-2xl border border-border bg-white p-5 shadow-soft md:hidden">
            <div className={DL_ICON_GROUP}>
              <dt className={DISC_LABEL}>
                <span aria-hidden="true" className={`${ICON_DISC} ${DL_ICON}`}>
                  <IdentificationCardIcon className="size-6" />
                </span>
                ЕИК
              </dt>
              <dd className="font-bold text-foreground tabular-nums">
                {settings.eik}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
