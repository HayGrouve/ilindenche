import type { Metadata } from "next";
import { pageOpenGraph } from "@/lib/seo";
import { SiteMapView } from "@/components/pages/SiteMapView";

export const metadata: Metadata = {
  title: "Карта на сайта",
  description:
    "Пълна карта на сайта на ДГ № 52 „Илинденче“ – София: страници, категории документи, групи, проекти, събития и правна информация.",
  alternates: {
    canonical: "/karta-na-sayta",
  },
  openGraph: pageOpenGraph({ path: "/karta-na-sayta" }),
};

export default function KartaNaSaytaPage() {
  return (
    <SiteMapView
      breadcrumbs={[{ label: "Карта на сайта" }]}
    />
  );
}
