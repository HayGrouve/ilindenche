import type { Metadata } from "next";
import Link from "next/link";
import { ImagesIcon } from "@phosphor-icons/react/dist/ssr";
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[{ label: "Начало", href: "/" }, { label: "Събития" }]}
      />

      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl leading-tight font-bold tracking-tight text-foreground sm:text-4xl">
            Събития
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            Празници, творчески работилници, изложби и споделени мигове от
            живота на децата и екипа в ДГ № 52 „Илинденче“.
          </p>
        </div>

        <Link href="/galeriya" className="btn-pill-outline self-start sm:self-end">
          <ImagesIcon weight="bold" className="size-4" aria-hidden="true" />
          Към Галерия
        </Link>
      </header>

      <EventsCatalog events={events} />
    </div>
  );
}
