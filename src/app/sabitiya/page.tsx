import type { Metadata } from "next";
import Link from "next/link";
import { EventsCatalog } from "@/components/editorial/EventsCatalog";
import {
  InnerPageBand,
  PAGE_BODY_GAP,
  PAGE_CONTAINER,
  PageHeader,
} from "@/components/pages/page-parts";
import { getAllEvents } from "@/lib/content";

export const metadata: Metadata = {
  title: "Събития",
  description:
    "Празници, изложби, открити занимания и актуални събития в ДГ № 52 „Илинденче“ – София.",
  alternates: {
    canonical: "/sabitiya",
  },
};

export default function EventsPage() {
  const events = getAllEvents();

  return (
    <div>
      <InnerPageBand>
        <PageHeader
          breadcrumbs={[{ label: "Събития" }]}
          title="Събития"
          lead="Празници, творчески работилници, изложби и споделени мигове от живота на децата и екипа в ДГ № 52 „Илинденче“."
        >
          <p className="mt-4">
            <Link href="/galeriya" className="link-text">
              Към Галерия
            </Link>
          </p>
        </PageHeader>
      </InnerPageBand>

      <div className={`${PAGE_CONTAINER} ${PAGE_BODY_GAP}`}>
        <EventsCatalog events={events} />
      </div>
    </div>
  );
}
