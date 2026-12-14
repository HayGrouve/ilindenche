import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import {
  DOCUMENT_CATEGORIES,
  announcementConfigSchema,
  classroomGroupFileSchema,
  classroomGroupSchema,
  documentFileSchema,
  documentRecordSchema,
  eventFrontmatterSchema,
  eventPostSchema,
  galleryAlbumFileSchema,
  galleryAlbumSchema,
  projectFrontmatterSchema,
  projectSchema,
  siteSettingsSchema,
  staticPageFrontmatterSchema,
  staticPageSchema,
  weeklyMenuFileSchema,
  weeklyMenuSchema,
  type AgeUnit,
  type AnnouncementConfig,
  type BuildingId,
  type ClassroomGroup,
  type DocumentCategory,
  type DocumentRecord,
  type EventPost,
  type GalleryAlbum,
  type Project,
  type ProjectStatus,
  type SiteSettings,
  type StaticPage,
  type WeeklyMenu,
} from "./types";
import { resolveMediaCdnUrl, rewriteMediaUrlsInMarkdown } from "./media-url";

export { resolveMediaCdnUrl, rewriteMediaUrlsInMarkdown };

const CONTENT_ROOT = path.join(process.cwd(), "content");
const SAFE_SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;

/**
 * Validates that a content slug contains only lowercase ASCII alphanumerics
 * and hyphens, strictly rejecting path traversal sequences (`..`, `/`, `\`, `%`).
 */
export function isSafeSlug(slug: string): boolean {
  return (
    typeof slug === "string" &&
    SAFE_SLUG_RE.test(slug) &&
    !slug.includes("..") &&
    !slug.includes("/") &&
    !slug.includes("\\") &&
    !slug.includes("%")
  );
}

/**
 * Provides a WCAG 1.1.1 compliant Bulgarian `alt` fallback when an editor
 * leaves the image description blank.
 */
export function resolveImageAlt(
  alt: string | undefined,
  fallbackTitle: string
): string {
  const trimmed = alt?.trim();
  if (trimmed) {
    return trimmed;
  }
  const title = fallbackTitle.trim();
  if (!title) {
    return "Снимка от ДГ № 52 „Илинденче“ – София";
  }
  // A title that already names the kindergarten needs no suffix.
  return title.includes("Илинденче")
    ? `Снимка към „${title}“`
    : `Снимка към „${title}“ – ДГ № 52 „Илинденче“`;
}

function readJsonFile(filePath: string): unknown {
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw) as unknown;
}

function listFilesWithExt(dirPath: string, extensions: readonly string[]): string[] {
  if (!fs.existsSync(dirPath)) {
    return [];
  }
  return fs
    .readdirSync(dirPath, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        extensions.some((ext) => entry.name.toLowerCase().endsWith(ext))
    )
    .map((entry) => entry.name)
    .sort();
}

function stripExtension(filename: string): string {
  return filename.replace(/\.(json|mdx|md)$/i, "");
}

function compareDesc(a: string, b: string): number {
  return b.localeCompare(a);
}

// ---------------------------------------------------------------------------
// 1. SiteSettings (singleton)
// ---------------------------------------------------------------------------

export function getSiteSettings(): SiteSettings {
  const filePath = path.join(CONTENT_ROOT, "settings", "site.json");
  const raw = readJsonFile(filePath);
  return siteSettingsSchema.parse(raw);
}

export function getAnnouncementBanner(): AnnouncementConfig {
  const filePath = path.join(CONTENT_ROOT, "announcement", "banner.json");
  const raw = readJsonFile(filePath);
  return announcementConfigSchema.parse(raw);
}

// ---------------------------------------------------------------------------
// 2. WeeklyMenu (Седмично меню)
// ---------------------------------------------------------------------------

export function getAllWeeklyMenus(): WeeklyMenu[] {
  const dirPath = path.join(CONTENT_ROOT, "menus");
  const files = listFilesWithExt(dirPath, [".json"]);

  const menus = files.map((filename) => {
    const slug = stripExtension(filename);
    const parsedFile = weeklyMenuFileSchema.parse(
      readJsonFile(path.join(dirPath, filename))
    );
    return weeklyMenuSchema.parse({
      ...parsedFile,
      pdfKindergarten: resolveMediaCdnUrl(parsedFile.pdfKindergarten),
      pdfNursery: resolveMediaCdnUrl(parsedFile.pdfNursery),
      slug,
    });
  });

  return menus.sort((a, b) => compareDesc(a.weekStart, b.weekStart));
}

/**
 * Menus the browser may need to pick „this week“ from (newest first): every
 * week that had not ended by `todayIso` (build time), plus the `pastCount`
 * newest finished weeks as a fallback. The final pick happens client-side in
 * Europe/Sofia time (`selectMenuWeek`), so a static build never freezes it.
 */
export function getRecentWeeklyMenus(
  todayIso: string,
  pastCount = 3
): WeeklyMenu[] {
  return selectRecentWeeklyMenus(getAllWeeklyMenus(), todayIso, pastCount);
}

/** The pure part of `getRecentWeeklyMenus`, for menus sorted newest first. */
export function selectRecentWeeklyMenus<
  T extends Pick<WeeklyMenu, "weekEnd">,
>(menus: readonly T[], todayIso: string, pastCount = 3): T[] {
  const upcoming = menus.filter((menu) => menu.weekEnd >= todayIso);
  const past = menus
    .filter((menu) => menu.weekEnd < todayIso)
    .slice(0, Math.max(0, pastCount));
  return [...upcoming, ...past];
}

export function getWeeklyMenuBySlug(slug: string): WeeklyMenu | null {
  if (!isSafeSlug(slug)) {
    return null;
  }
  const filePath = path.join(CONTENT_ROOT, "menus", `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const parsedFile = weeklyMenuFileSchema.parse(readJsonFile(filePath));
  return weeklyMenuSchema.parse({
    ...parsedFile,
    pdfKindergarten: resolveMediaCdnUrl(parsedFile.pdfKindergarten),
    pdfNursery: resolveMediaCdnUrl(parsedFile.pdfNursery),
    slug,
  });
}

// ---------------------------------------------------------------------------
// 3. EventPost (Събития)
// ---------------------------------------------------------------------------

/**
 * Turns Tina reference values (`content/projects/bdp.mdx`) into project slugs,
 * dropping blanks, unsafe values and duplicates.
 */
export function toProjectSlugs(
  refs: readonly ({ project?: string } | null)[] | null | undefined
): string[] {
  const slugs = new Set<string>();
  for (const ref of refs ?? []) {
    const raw = ref?.project;
    if (!raw) continue;
    const slug = stripExtension(path.posix.basename(raw.replace(/\\/g, "/")));
    if (isSafeSlug(slug)) {
      slugs.add(slug);
    }
  }
  return Array.from(slugs);
}

function parseEventFile(filePath: string, slug: string): EventPost {
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);
  const frontmatter = eventFrontmatterSchema.parse(data);

  const { projects, ...rest } = frontmatter;

  return eventPostSchema.parse({
    ...rest,
    projectSlugs: toProjectSlugs(projects),
    coverImage: resolveMediaCdnUrl(frontmatter.coverImage),
    coverAlt: resolveImageAlt(undefined, frontmatter.title),
    gallery: frontmatter.gallery.map((item) => ({
      ...item,
      src: resolveMediaCdnUrl(item.src) ?? item.src,
      alt: resolveImageAlt(item.caption, frontmatter.title),
    })),
    slug,
    body: rewriteMediaUrlsInMarkdown(content.trim()),
  });
}

export function getAllEvents(): EventPost[] {
  const dirPath = path.join(CONTENT_ROOT, "events");
  const files = listFilesWithExt(dirPath, [".mdx", ".md"]);

  return files
    .map((filename) =>
      parseEventFile(path.join(dirPath, filename), stripExtension(filename))
    )
    .sort((a, b) => compareDesc(a.date, b.date) || a.slug.localeCompare(b.slug));
}

/** Events that reference the given project, newest first. */
export function getEventsForProject(projectSlug: string): EventPost[] {
  return getAllEvents().filter((event) =>
    event.projectSlugs.includes(projectSlug)
  );
}

export function getEventBySlug(slug: string): EventPost | null {
  if (!isSafeSlug(slug)) {
    return null;
  }
  const dirPath = path.join(CONTENT_ROOT, "events");
  for (const ext of [".mdx", ".md"]) {
    const filePath = path.join(dirPath, `${slug}${ext}`);
    if (fs.existsSync(filePath)) {
      return parseEventFile(filePath, slug);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// 4. Document (Документи)
// ---------------------------------------------------------------------------

export function getAllDocuments(options?: {
  category?: DocumentCategory;
  includeArchived?: boolean;
}): DocumentRecord[] {
  const dirPath = path.join(CONTENT_ROOT, "documents");
  const files = listFilesWithExt(dirPath, [".json"]);

  let docs = files.map((filename) => {
    const slug = stripExtension(filename);
    const parsedFile = documentFileSchema.parse(
      readJsonFile(path.join(dirPath, filename))
    );
    return documentRecordSchema.parse({
      ...parsedFile,
      file: resolveMediaCdnUrl(parsedFile.file),
      slug,
    });
  });

  if (options?.category) {
    docs = docs.filter((doc) => doc.category === options.category);
  }

  if (!options?.includeArchived) {
    docs = docs.filter((doc) => !doc.archived);
  }

  return docs.sort(
    (a, b) =>
      compareDesc(a.publishedDate, b.publishedDate) ||
      a.title.localeCompare(b.title, "bg")
  );
}

export function getDocumentBySlug(slug: string): DocumentRecord | null {
  if (!isSafeSlug(slug)) {
    return null;
  }
  const filePath = path.join(CONTENT_ROOT, "documents", `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const parsedFile = documentFileSchema.parse(readJsonFile(filePath));
  return documentRecordSchema.parse({
    ...parsedFile,
    file: resolveMediaCdnUrl(parsedFile.file),
    slug,
  });
}

export function getDocumentCategoryCounts(
  includeArchived = false
): Record<DocumentCategory, number> {
  const counts = Object.fromEntries(
    DOCUMENT_CATEGORIES.map((category) => [category, 0])
  ) as Record<DocumentCategory, number>;

  const docs = getAllDocuments({ includeArchived });
  for (const doc of docs) {
    counts[doc.category] += 1;
  }
  return counts;
}

// ---------------------------------------------------------------------------
// 5. Project (Проекти)
// ---------------------------------------------------------------------------

function parseProjectFile(filePath: string, slug: string): Project {
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);
  const frontmatter = projectFrontmatterSchema.parse(data);

  return projectSchema.parse({
    ...frontmatter,
    coverImage: resolveMediaCdnUrl(frontmatter.coverImage),
    coverAlt: resolveImageAlt(undefined, frontmatter.title),
    gallery: frontmatter.gallery.map((item) => ({
      ...item,
      src: resolveMediaCdnUrl(item.src) ?? item.src,
      alt: resolveImageAlt(item.caption, frontmatter.title),
    })),
    slug,
    body: rewriteMediaUrlsInMarkdown(content.trim()),
  });
}

export function getAllProjects(status?: ProjectStatus): Project[] {
  const dirPath = path.join(CONTENT_ROOT, "projects");
  const files = listFilesWithExt(dirPath, [".mdx", ".md"]);

  let projects = files.map((filename) =>
    parseProjectFile(path.join(dirPath, filename), stripExtension(filename))
  );

  if (status) {
    projects = projects.filter((project) => project.status === status);
  }

  return projects.sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === "active" ? -1 : 1;
    }
    return a.title.localeCompare(b.title, "bg");
  });
}

export function getProjectBySlug(slug: string): Project | null {
  if (!isSafeSlug(slug)) {
    return null;
  }
  const dirPath = path.join(CONTENT_ROOT, "projects");
  for (const ext of [".mdx", ".md"]) {
    const filePath = path.join(dirPath, `${slug}${ext}`);
    if (fs.existsSync(filePath)) {
      return parseProjectFile(filePath, slug);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// 6. ClassroomGroup (Групи)
// ---------------------------------------------------------------------------

export function getAllGroups(filter?: {
  ageUnit?: AgeUnit;
  building?: BuildingId;
}): ClassroomGroup[] {
  const dirPath = path.join(CONTENT_ROOT, "groups");
  const files = listFilesWithExt(dirPath, [".json"]);

  let groups = files.map((filename) => {
    const slug = stripExtension(filename);
    const parsedFile = classroomGroupFileSchema.parse(
      readJsonFile(path.join(dirPath, filename))
    );
    return classroomGroupSchema.parse({
      ...parsedFile,
      photo: resolveMediaCdnUrl(parsedFile.photo),
      photoAlt: parsedFile.photo
        ? resolveImageAlt(undefined, parsedFile.name)
        : undefined,
      slug,
    });
  });

  if (filter?.ageUnit) {
    groups = groups.filter((group) => group.ageUnit === filter.ageUnit);
  }
  if (filter?.building) {
    groups = groups.filter((group) => group.building === filter.building);
  }

  return groups.sort(
    (a, b) => a.order - b.order || a.name.localeCompare(b.name, "bg")
  );
}

export function getGroupBySlug(slug: string): ClassroomGroup | null {
  if (!isSafeSlug(slug)) {
    return null;
  }
  const filePath = path.join(CONTENT_ROOT, "groups", `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const parsedFile = classroomGroupFileSchema.parse(readJsonFile(filePath));
  return classroomGroupSchema.parse({
    ...parsedFile,
    photo: resolveMediaCdnUrl(parsedFile.photo),
    photoAlt: parsedFile.photo
      ? resolveImageAlt(undefined, parsedFile.name)
      : undefined,
    slug,
  });
}

// ---------------------------------------------------------------------------
// 7. GalleryAlbum (Албуми)
// ---------------------------------------------------------------------------

export function getAllAlbums(): GalleryAlbum[] {
  const dirPath = path.join(CONTENT_ROOT, "albums");
  const files = listFilesWithExt(dirPath, [".json"]);

  return files
    .map((filename) => {
      const slug = stripExtension(filename);
      const parsedFile = galleryAlbumFileSchema.parse(
        readJsonFile(path.join(dirPath, filename))
      );
      return galleryAlbumSchema.parse({
        ...parsedFile,
        coverImage: resolveMediaCdnUrl(parsedFile.coverImage),
        coverAlt: resolveImageAlt(undefined, parsedFile.title),
        photos: parsedFile.photos.map((photo) => ({
          ...photo,
          src: resolveMediaCdnUrl(photo.src) ?? photo.src,
          alt: resolveImageAlt(photo.caption, parsedFile.title),
        })),
        slug,
      });
    })
    .sort((a, b) => compareDesc(a.date, b.date));
}

export function getAlbumBySlug(slug: string): GalleryAlbum | null {
  if (!isSafeSlug(slug)) {
    return null;
  }
  const filePath = path.join(CONTENT_ROOT, "albums", `${slug}.json`);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const parsedFile = galleryAlbumFileSchema.parse(readJsonFile(filePath));
  return galleryAlbumSchema.parse({
    ...parsedFile,
    coverImage: resolveMediaCdnUrl(parsedFile.coverImage),
    coverAlt: resolveImageAlt(undefined, parsedFile.title),
    photos: parsedFile.photos.map((photo) => ({
      ...photo,
      src: resolveMediaCdnUrl(photo.src) ?? photo.src,
      alt: resolveImageAlt(photo.caption, parsedFile.title),
    })),
    slug,
  });
}

// ---------------------------------------------------------------------------
// 8. StaticPage (Страници)
// ---------------------------------------------------------------------------

function parseStaticPageFile(filePath: string, slug: string): StaticPage {
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);
  const frontmatter = staticPageFrontmatterSchema.parse(data);

  return staticPageSchema.parse({
    ...frontmatter,
    slug,
    body: rewriteMediaUrlsInMarkdown(content.trim()),
  });
}

export function getAllStaticPages(): StaticPage[] {
  const dirPath = path.join(CONTENT_ROOT, "pages");
  const files = listFilesWithExt(dirPath, [".mdx", ".md"]);

  return files
    .map((filename) =>
      parseStaticPageFile(path.join(dirPath, filename), stripExtension(filename))
    )
    .sort((a, b) => a.title.localeCompare(b.title, "bg"));
}

export function getStaticPageBySlug(slug: string): StaticPage | null {
  if (!isSafeSlug(slug)) {
    return null;
  }
  const dirPath = path.join(CONTENT_ROOT, "pages");
  for (const ext of [".mdx", ".md"]) {
    const filePath = path.join(dirPath, `${slug}${ext}`);
    if (fs.existsSync(filePath)) {
      return parseStaticPageFile(filePath, slug);
    }
  }
  return null;
}
