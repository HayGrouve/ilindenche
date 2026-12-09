import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/editorial/Breadcrumbs";
import { EventsCatalog } from "@/components/editorial/EventsCatalog";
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
    <div className="mx-auto w-full max-w-6xl px-5 pt-8 lg:px-8 lg:pt-10">
      <Breadcrumbs
        items={[{ label: "Начало", href: "/" }, { label: "Събития" }]}
      />

      <header className="mb-10 lg:mb-14">
        <h1 className="type-h1 font-extrabold text-foreground">Събития</h1>
        <p className="mt-5 max-w-[65ch] type-lead text-foreground">
          Празници, творчески работилници, изложби и споделени мигове от
          живота на децата и екипа в ДГ № 52 „Илинденче“.
        </p>
        <p className="mt-4">
          <Link href="/galeriya" className="link-text">
            Към Галерия
          </Link>
        </p>
      </header>

      <EventsCatalog events={events} />
    </div>
  );
}
