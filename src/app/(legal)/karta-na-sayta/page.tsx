import type { Metadata } from "next";
import { SiteMapView } from "@/components/pages/SiteMapView";

export const metadata: Metadata = {
  title: "Карта на сайта",
  description:
    "Пълна карта на сайта на ДГ № 52 „Илинденче“ – София: страници, категории документи, групи, проекти, събития и правна информация.",
  alternates: {
    canonical: "/karta-na-sayta",
  },
};

export default function KartaNaSaytaPage() {
  return (
    <SiteMapView
      sectionLabel="Навигация"
      breadcrumbs={[{ label: "Карта на сайта" }]}
    />
  );
}
