import type { MetadataRoute } from "next";
import { getContentGitDates } from "@/lib/git-dates";
import { buildSitemapEntries } from "@/lib/sitemap-entries";

/**
 * Canonical URLs for ДГ № 52 „Илинденче“: static routes, all document
 * categories and every Събитие, Проект, Група and Албум. Built at deploy time;
 * `lastModified` comes from the content's last git commit (see
 * `src/lib/sitemap-entries.ts`).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return buildSitemapEntries(getContentGitDates());
}
