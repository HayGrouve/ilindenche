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

export default function ZaNasKartaNaSaytaPage() {
  return (
    <SiteMapView
      sectionLabel="За нас"
      breadcrumbs={[
        { label: "За нас", href: "/za-nas/koi-sme-nie" },
        { label: "Карта на сайта" },
      ]}
    />
  );
}
