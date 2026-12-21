import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { notFound } from "next/navigation";
import { UpcomingParentMeetings } from "@/components/editorial/UpcomingParentMeetings";
import { selectEventsForLiveSplit } from "@/components/editorial/event-schedule";
import { toEventSummary } from "@/components/editorial/event-summary";
import { StaticPageTemplate } from "@/components/pages/StaticPageTemplate";
import { getSofiaDateIso } from "@/lib/sofia-date";
import { SideLinks, SidePanel } from "@/components/pages/page-parts";
import { getAllEvents, getStaticPageBySlug } from "@/lib/content";

export function generateMetadata(): Metadata {
  const page = getStaticPageBySlug("roditelski-sreshti");
  return {
    title: page?.title ?? "Родителски срещи",
    description:
      page?.subtitle ??
      "График и информация за родителските срещи по групи в ДГ № 52 „Илинденче“ – София.",
    alternates: { canonical: "/za-roditelite/roditelski-sreshti" },
    openGraph: pageOpenGraph({ path: "/za-roditelite/roditelski-sreshti" }),
  };
}

export default function RoditelskiSreshtiPage() {
  const page = getStaticPageBySlug("roditelski-sreshti");
  if (!page) {
    notFound();
  }

  // Parent meetings on or after the build day; the browser drops the ones that
  // have passed since. None at build time means none can appear later.
  const buildTodayIso = getSofiaDateIso();
  const meetings = selectEventsForLiveSplit(
    getAllEvents().filter((event) => event.isParentMeeting),
    buildTodayIso,
    0
  ).map(toEventSummary);

  const aside = (
    <SidePanel title="Свържете се с екипа">
      <p>
        Запознайте се с групите в Сграда 1 и Сграда 2 или се обърнете към нас за
        допълнителна информация.
      </p>
      <SideLinks
        items={[
          { label: "Екип и групи", href: "/ekip" },
          { label: "Контакти и приемно време", href: "/kontakti" },
          { label: "Обществен съвет", href: "/dokumenti/obshtestven-savet" },
        ]}
      />
    </SidePanel>
  );

  return (
    <StaticPageTemplate
      title={page.title}
      subtitle={page.subtitle}
      breadcrumbs={[
        { label: "За родителите" },
        { label: page.title },
      ]}
      updatedAt={page.updatedAt}
      topCallout={
        meetings.length > 0 ? (
          <UpcomingParentMeetings
            events={meetings}
            buildTodayIso={buildTodayIso}
          />
        ) : undefined
      }
      markdownBody={page.body}
      photos={page.gallery}
      aside={aside}
    />
  );
}
