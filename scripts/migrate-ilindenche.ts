import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  DEFAULT_MEDIA_CDN_URL,
  TIER_1_PAGE_REDIRECT_MAP,
  TIER_2_DOWNLOAD_MAP,
} from "../src/lib/redirects";
import {
  classroomGroupFileSchema,
  documentFileSchema,
  eventFrontmatterSchema,
  galleryAlbumFileSchema,
  projectFrontmatterSchema,
  siteSettingsSchema,
  staticPageFrontmatterSchema,
  type BuildingId,
  type DocumentCategory,
  type GroupTeacher,
} from "../src/lib/types";

const LIVE_ORIGIN = "https://ilindenche.net";
const MEDIA_CDN = (
  process.env.NEXT_PUBLIC_S3_CDN_URL || DEFAULT_MEDIA_CDN_URL
).replace(/\/$/, "");
const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const PUBLIC_IMAGES_DIR = path.join(ROOT, "public", "images");
const MANIFEST_PATH = path.join(ROOT, "scripts", "media-manifest.json");

// ---------------------------------------------------------------------------
// Media manifest types (consumed by scripts/upload-to-r2.ts)
// ---------------------------------------------------------------------------

export interface MediaAssetEntry {
  id: string;
  kind: "document" | "menu" | "event-photo" | "project-photo" | "album-photo";
  sourceUrl: string;
  r2Key: string;
  cdnUrl: string;
  contentType: string;
  legacyDownloadId?: number;
  sourcePage?: string;
  contentFile?: string;
  role?: "cover" | "gallery";
  alt?: string;
  notes?: string;
}

export interface MediaManifest {
  generatedAt: string;
  sourceOrigin: string;
  mediaCdnUrl: string;
  summary: {
    totalAssets: number;
    legacyDownloads: number;
    legacyUploads: number;
    googleDrivePdfs: number;
    menuPdfs: number;
    eventPhotos: number;
    projectPhotos: number;
    albumPhotos: number;
  };
  assets: MediaAssetEntry[];
}

// ---------------------------------------------------------------------------
// HTML fetching & normalization utilities
// ---------------------------------------------------------------------------

async function fetchText(pathname: string): Promise<string> {
  const url = pathname.startsWith("http")
    ? pathname
    : `${LIVE_ORIGIN}${pathname}`;
  const res = await fetch(url, {
    headers: {
      "User-Agent": "IlindencheMigrationBot/1.0 (+https://ilindenche.net)",
      Accept: "text/html,application/xhtml+xml",
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} while fetching ${url}`);
  }
  return res.text();
}

async function fetchBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": "IlindencheMigrationBot/1.0 (+https://ilindenche.net)",
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} while fetching ${url}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&bdquo;/gi, "„")
    .replace(/&ldquo;/gi, "“")
    .replace(/&rdquo;/gi, "”")
    .replace(/&laquo;/gi, "«")
    .replace(/&raquo;/gi, "»")
    .replace(/&ndash;/gi, "–")
    .replace(/&mdash;/gi, "—")
    .replace(/&hellip;/gi, "…")
    .replace(/&quot;/gi, '"')
    .replace(/&#34;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCharCode(Number.parseInt(code, 10))
    );
}

function normalizeBulgarianPunctuation(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/,{2}\s*([^"\n]+)"/g, "„$1“")
    .replace(/"([^"\n]+)"/g, "„$1“")
    .replace(/\?{3,}[✨★☆]*/g, "")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,;:])([^\s\d„“"”')\]])/g, "$1 $2")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function extractMainChunk(html: string): string {
  const textTableIdx = html.indexOf('class="text_table');
  if (textTableIdx !== -1) {
    const start = html.indexOf(">", textTableIdx) + 1;
    let end = html.indexOf('<div class="pswp"', start);
    if (end === -1) end = html.indexOf('<div class="footer', start);
    if (end === -1) end = html.length;
    return html.slice(start, end);
  }
  const mainIdx = html.indexOf('role="main"');
  if (mainIdx !== -1) {
    const start = html.indexOf(">", mainIdx) + 1;
    let end = html.indexOf('<div class="pswp"', start);
    if (end === -1) end = html.indexOf('<div class="footer', start);
    if (end === -1) end = html.length;
    return html.slice(start, end);
  }
  return html;
}

function extractH1(html: string): string {
  const match = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
  if (!match) return "";
  return decodeHtmlEntities(match[1].replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function extractImagesFromChunk(chunk: string): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();

  const pushIfValid = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    // Skip broken Google Drive HTML viewer <img> tags
    if (trimmed.includes("drive.google.com")) return;
    // Skip legacy template icons / thumbnails that aren't event/project content
    if (/\/images\/(?:logo\.png|18_1\.png|21_1\.png|25_1\.png)$/i.test(trimmed)) {
      return;
    }
    const clean = trimmed.split("?")[0];
    if (!seen.has(clean)) {
      seen.add(clean);
      urls.push(trimmed);
    }
  };

  for (const match of chunk.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) {
    pushIfValid(match[1]);
  }
  for (const match of chunk.matchAll(
    /<a[^>]+href=["']([^"']+\.(?:jpg|jpeg|png|webp))["']/gi
  )) {
    pushIfValid(match[1]);
  }

  return urls;
}

function htmlToParagraphs(chunk: string): string[] {
  const withoutGallery = chunk
    .replace(/<div class="pswp_gallery">[\s\S]*$/i, "")
    .replace(/<div class="text_table_line"><\/div>[\s\S]*$/i, "")
    .replace(/<h1[\s\S]*?<\/h1>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  const withBreaks = withoutGallery
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const decoded = decodeHtmlEntities(withBreaks);
  return decoded
    .split(/\n+/)
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => line.length > 0 && line !== "-" && line !== ".");
}

function yamlString(value: string): string {
  return JSON.stringify(value);
}

function serializeFrontmatter(
  fields: Record<string, string | boolean | unknown[] | undefined>
): string {
  const lines: string[] = ["---"];
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    if (typeof value === "boolean") {
      lines.push(`${key}: ${value}`);
    } else if (Array.isArray(value)) {
      lines.push(`${key}: ${JSON.stringify(value)}`);
    } else {
      lines.push(`${key}: ${yamlString(value)}`);
    }
  }
  lines.push("---");
  return lines.join("\n");
}

function ensureDir(dirPath: string): void {
  fs.mkdirSync(dirPath, { recursive: true });
}

function writeJsonValidated<T>(
  filePath: string,
  data: T,
  validator: { parse: (v: unknown) => unknown }
): void {
  validator.parse(data);
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

function writeMdxValidated(
  filePath: string,
  frontmatter: Record<string, string | boolean | unknown[] | undefined>,
  body: string,
  validator: { parse: (v: unknown) => unknown }
): void {
  validator.parse(frontmatter);
  ensureDir(path.dirname(filePath));
  const content = `${serializeFrontmatter(frontmatter)}\n\n${body.trim()}\n`;
  fs.writeFileSync(filePath, content, "utf8");
}

function mimeFromUrl(url: string): string {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".pdf")) return "application/pdf";
  if (clean.endsWith(".pptx")) {
    return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  }
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function extFromUrl(url: string): string {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".png")) return ".png";
  if (clean.endsWith(".webp")) return ".webp";
  return ".jpg";
}

// ---------------------------------------------------------------------------
// 1. Crop real building photos from https://ilindenche.net/images/us-bg-1.jpg
// ---------------------------------------------------------------------------

async function cropBuildingPhotos(): Promise<void> {
  ensureDir(PUBLIC_IMAGES_DIR);
  const rawBuffer = await fetchBuffer(`${LIVE_ORIGIN}/images/us-bg-1.jpg`);

  // Top-left quadrant (Сграда 1) — trimmed below baked-in white header text & inside collage seam
  await sharp(rawBuffer)
    .extract({ left: 0, top: 98, width: 628, height: 230 })
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(PUBLIC_IMAGES_DIR, "sgrada-1.jpg"));

  // Bottom-right quadrant (Сграда 2) — trimmed cleanly inside collage seam
  await sharp(rawBuffer)
    .extract({ left: 652, top: 368, width: 628, height: 276 })
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(PUBLIC_IMAGES_DIR, "sgrada-2.jpg"));
}

// ---------------------------------------------------------------------------
// 2. SiteSettings (real contacts from /kontakti/)
// ---------------------------------------------------------------------------

function writeSiteSettings(): void {
  const settings = {
    kindergartenName: "Общинска детска градина № 52 „Илинденче“",
    shortName: "ДГ № 52 „Илинденче“",
    eik: "000666066",
    municipality: "Район „Илинден“, Столична община, гр. София",
    workingHours: "07:00 – 19:00 ч. (понеделник – петък)",
    email: "info-2206985@edu.mon.bg",
    admissionsPortalUrl: "https://kg.sofia.bg/",
    caisEopUrl: "https://app.eop.bg/",
    announcement: {
      active: false,
      message:
        "Заповядайте на Деня на отворените врати в ДГ № 52 „Илинденче“. Подробна информация за приема ще откриете в раздел „За родителите“.",
      linkHref: "/za-roditelite/priem",
      linkLabel: "Информация за приема",
    },
    building1: {
      id: "building-1" as const,
      label: "Сграда 1",
      address: "ж.к. Света Троица, ул. „Пловдив“ № 25, гр. София 1309",
      district: "Район „Илинден“",
      phone: "+359 2 426 37 77",
      email: "info-2206985@edu.mon.bg",
      workingHours: "07:00 – 19:00 ч. (понеделник – петък)",
      visitingHours:
        "Вторник – четвъртък: 08:30 – 10:00 ч.; Сряда: 15:30 – 17:00 ч. (с предварителна уговорка на 0884 801 576)",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=%D0%94%D0%93+52+%D0%98%D0%BB%D0%B8%D0%BD%D0%B4%D0%B5%D0%BD%D1%87%D0%B5+%D1%83%D0%BB.+%D0%9F%D0%BB%D0%BE%D0%B2%D0%B4%D0%B8%D0%B2+25+%D0%A1%D0%BE%D1%84%D0%B8%D1%8F",
      notes:
        "Построена през 1949 г. – администрация, кабинет на директора и 5 градински групи с обширен озеленен двор.",
    },
    building2: {
      id: "building-2" as const,
      label: "Сграда 2",
      address: "ж.к. Захарна фабрика, ул. „Кукуш“ № 15, гр. София 1309",
      district: "Район „Илинден“",
      phone: "+359 2 426 77 80",
      email: "info-2206985@edu.mon.bg",
      workingHours: "07:00 – 19:00 ч. (понеделник – петък)",
      visitingHours:
        "Вторник – четвъртък: 08:30 – 10:00 ч.; Четвъртък: 15:30 – 17:00 ч. (с предварителна уговорка на 0884 801 576)",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=%D1%83%D0%BB.+%D0%9A%D1%83%D0%BA%D1%83%D1%88+15+%D0%97%D0%B0%D1%85%D0%B0%D1%80%D0%BD%D0%B0+%D1%84%D0%B0%D0%B1%D1%80%D0%B8%D0%BA%D0%B0+%D0%A1%D0%BE%D1%84%D0%B8%D1%8F",
      notes:
        "Открита през 2011 г. – съвременна сграда с яслена група „Мечо Пух“, 5 градински групи и самостоятелни площадки.",
    },
    director: {
      name: "Ваня Платонова",
      title: "Директор",
      visitingHours:
        "Вторник – четвъртък: 08:30 – 10:00 ч.; Сряда (Сграда 1) и Четвъртък (Сграда 2): 15:30 – 17:00 ч.",
      phone: "+359 884 801 576",
    },
    dpo: {
      name: "Длъжностно лице по защита на данните (подлежи на актуализация след потвърждение от КЗЛД)",
      email: "info-2206985@edu.mon.bg",
      phone: "+359 2 426 37 77",
    },
  };

  writeJsonValidated(
    path.join(CONTENT_DIR, "settings", "site.json"),
    settings,
    siteSettingsSchema
  );
}

// ---------------------------------------------------------------------------
// 3. Migrate all 13 Events (content/events/*.mdx)
// ---------------------------------------------------------------------------

interface EventMigrationSpec {
  legacyPath: string;
  slug: string;
  date: string;
  titleOverride?: string;
  summary: string;
  featured?: boolean;
  coverAlt: string;
  bodyOverride?: (liveParagraphs: string[]) => string;
}

const EVENT_SPECS: readonly EventMigrationSpec[] = [
  {
    legacyPath:
      "/sabitiya/chestvane-na-1-vi-noemvri-den-na-narodnite-buditelite-praznik-na-duhovnostta-znanieto-i-rodolyuyubieto-v-dg-52-ilindenche.html",
    slug: "2026-11-02-den-na-narodnite-buditeli",
    date: "2026-11-02",
    titleOverride:
      "Честване на 1 ноември – Ден на народните будители в ДГ № 52 „Илинденче“",
    summary:
      "Тържествена програма със стихотворения, песни и поднасяне на цветя в салоните на Сграда 1 и Сграда 2 по случай Деня на народните будители.",
    featured: true,
    coverAlt:
      "Децата от ДГ № 52 „Илинденче“ отбелязват Деня на народните будители",
  },
  {
    legacyPath:
      "/sabitiya/oktomvri-mesec-na-tikvata-simvol-na-plodorodieto-i-svetlinata.html",
    slug: "2026-10-21-mesec-na-tikvata",
    date: "2026-10-21",
    titleOverride:
      "Творческа работилница в група „Делфин“ – „Месец на тиквата, символ на плодородието и светлината“",
    summary:
      "На 21 октомври занималнята на група „Делфин“ се превърна в творческа работилница, в която деца и родители създадоха оригинални есенни тиквени герои.",
    featured: true,
    coverAlt:
      "Есенна творческа работилница в група „Делфин“ – Месец на тиквата",
  },
  {
    legacyPath: "/sabitiya/01-06-2026g-parvi-yuni-den-na-deteto.html",
    slug: "2026-06-01-den-na-deteto",
    date: "2026-06-01",
    titleOverride: "1 юни – Ден на детето и изпращане на подготвителните групи",
    summary:
      "Тържествено връчване на удостоверения на подготвителните групи „Слънчице“, „Смехурани“ и „Здравец“, театрална постановка и куклено представление.",
    featured: true,
    coverAlt:
      "Празник за 1 юни – Ден на детето в ДГ № 52 „Илинденче“",
    bodyOverride: () =>
      [
        "По случай **1 юни – Международния ден на детето** в **ДГ № 52 „Илинденче“** организирахме празнична програма за всички възрастови групи:",
        "### Тържествено изпращане на бъдещите първокласници",
        "Официално изпращане на децата от подготвителните групи **„Слънчице“**, **„Смехурани“** и **„Здравец“** и тържествено връчване на удостоверенията им за завършено предучилищно образование.",
        "### Театрална постановка „150 години от подвига на Христо Ботев“",
        "Спектакъл, посветен на най-важните моменти от живота и делото на Христо Ботев и неговата чета, адаптиран за всички възрастови групи – от първа до четвърта.",
        "### Образователно куклено представление с беседи, приказки и гатанки",
        "Среща с творчеството на детската писателка **Диана Ангелова**, която пише за деца в различни жанрове – стихотворения, приказки и гатанки. Нейният талант се проявява ярко в стихотворните приказки, които завладяват детската аудитория и оживяват чрез театрализация.",
      ].join("\n\n"),
  },
  {
    legacyPath:
      "/sabitiya/24-05-2026g-denya-na-svetite-bratya-kiril-i-metodiy-praznik-na-balgarskata-azbuka-prosveta-i-kultura.html",
    slug: "2026-05-24-den-na-balgarskata-azbuka",
    date: "2026-05-24",
    titleOverride:
      "24 май – Празник на българската азбука, просвета и култура: специален гост Петя Дикова",
    summary:
      "По случай Празника на буквите децата от първа и втора група в Сграда 1 посрещат Петя Дикова – „Посланик на четенето и книгите“, за четене на приказки, етюди и гатанки.",
    featured: false,
    coverAlt:
      "Честване на 24 май в ДГ № 52 „Илинденче“ със специален гост Петя Дикова",
  },
  {
    legacyPath: "/sabitiya/den-na-otvorenite-vrati.html",
    slug: "2026-04-29-den-na-otvorenite-vrati",
    date: "2026-04-29",
    titleOverride: "Ден на отворените врати в Сграда 1 и Сграда 2",
    summary:
      "Покана към родителите за Ден на отворените врати на 29 април в Сграда 2 (ул. „Кукуш“) и на 30 април в Сграда 1 (ул. „Пловдив“ № 25) със срещи с учители и специалисти.",
    featured: false,
    coverAlt: "Ден на отворените врати в ДГ № 52 „Илинденче“",
    bodyOverride: () =>
      [
        "Уважаеми родители,",
        "За нас е удоволствие да Ви поканим в нашия дом и да станете част от голямото семейство на **ДГ № 52 „Илинденче“**.",
        "Заповядайте на **Ден на отворените врати**:",
        "- **29.04.2026 г. (сряда)** – в **Сграда 2** на ул. „Кукуш“ № 15 (ул. „Кукуш“ № 1)\n- **30.04.2026 г. (четвъртък)** – в **Сграда 1** на ул. „Пловдив“ № 25",
        "### Програма за 29.04.2026 г. (сряда) – Сграда 2",
        "Можете да се включите активно в ежедневието на децата:",
        "- **Яслена група (учебна 2025/2026 г.):** сутрин от 09:00 до 10:00 ч. · следобед от 16:00 до 17:00 ч.\n- **Първа до четвърта възрастова група (учебна 2025/2026 г.):** сутрин от 09:30 до 11:00 ч. · следобед от 15:30 до 17:00 ч.",
        "**Срещи за новоприети деца (учебна 2026/2027 г.):**",
        "- **17:00 – 17:30 ч. (яслена група):** среща с психолог, логопед и ресурсен учител.\n- **17:30 – 18:00 ч. (първа възрастова група):** среща с учители на първа група, психолог, логопед и ресурсен учител.",
        "### Програма за 30.04.2026 г. (четвъртък) – Сграда 1",
        "Можете да се включите активно в ежедневието на децата:",
        "- **Първа до четвърта възрастова група (учебна 2025/2026 г.):** сутрин от 09:30 до 11:00 ч. · следобед от 15:30 до 17:00 ч.\n- **17:00 – 18:00 ч. (първа възрастова група за учебната 2026/2027 г.):** среща с учители на първа група, психолог, логопед и ресурсен учител.",
        "### По време на срещите ще имате възможност да:",
        "- се запознаете и да зададете своите въпроси към бъдещите учители на Вашите деца;\n- разговаряте с нашия психолог, логопед и ресурсен учител;\n- научите повече за организацията на нашата образователна институция;\n- получите ценни насоки как да осигурите плавен преход и адаптация, за да бъде Вашето дете спокойно и щастливо, а Вие – уверени във Вашите действия.",
        "Вярваме, че доброто сътрудничество е ключът към успеха, затова ще споделяме с Вас всяка стъпка, която касае нашата образователна институция!",
      ].join("\n\n"),
  },
  {
    legacyPath: "/sabitiya/zlatna-esen-v-nashata-gradina.html",
    slug: "2025-11-13-zlatna-esen-v-nashata-gradina",
    date: "2025-11-13",
    titleOverride: "Златна есен в нашата градина",
    summary:
      "Децата от ДГ № 52 „Илинденче“ се превърнаха в малки майстори-готвачи и с огромно вълнение приготвиха своя домашна есенна туршия.",
    featured: false,
    coverAlt:
      "Есенно кулинарно занимание „Златна есен в нашата градина“ в ДГ № 52 „Илинденче“",
  },
  {
    legacyPath: "/sabitiya/o.html",
    slug: "2025-08-19-obyava-dod-folknetika",
    date: "2025-08-19",
    titleOverride: "Обява за допълнителна образователна дейност „Фолкнетика“",
    summary:
      "Официална обява за провеждане на конкурс за допълнителна образователна дейност „Фолкнетика“ в ДГ № 52 „Илинденче“ за учебната 2025/2026 година.",
    featured: false,
    coverAlt: "Обява за допълнителна образователна дейност „Фолкнетика“",
    bodyOverride: () =>
      [
        "Публикуваме официалната обява за допълнителна образователна дейност **„Фолкнетика“** в **ДГ № 52 „Илинденче“**.",
        `Можете да се запознаете с пълните условия и изисквания в приложения документ: [Обява за конкурс ДОД „Фолкнетика“ (PDF)](${MEDIA_CDN}/documents/obyava-dod-folknetika-2025.pdf).`,
        "Всички актуални и архивни конкурсни документи за допълнителни образователни дейности са достъпни и в раздел [Документи – Допълнителни образователни дейности](/dokumenti/dopalnitelni-obrazovatelni-deynosti).",
      ].join("\n\n"),
  },
  {
    legacyPath: "/sabitiya/s-grizha-za-po-malkite.html",
    slug: "2025-04-03-s-grizha-za-po-malkite",
    date: "2025-04-03",
    titleOverride: "С грижа за по-малките",
    summary:
      "Децата от група „Пинокио“ преведоха безопасно по пешеходната пътека по-малките си приятели от група „Цвете“ и показаха отлични знания за движението.",
    featured: false,
    coverAlt:
      "Съвместно занимание по пътна безопасност между група „Пинокио“ и група „Цвете“",
  },
  {
    legacyPath: "/sabitiya/uchihme-igrahme-i-se-zabavlyavahme.html",
    slug: "2025-04-02-uchihme-igrahme-i-se-zabavlyavahme",
    date: "2025-04-02",
    titleOverride: "Учихме, играхме и се забавлявахме!",
    summary:
      "Децата от четвърта група „Здравец“ посрещнаха приятелите си от трета група „Смехурани“ за съвместно занимание по безопасност на движението.",
    featured: false,
    coverAlt:
      "Децата от четвърта група „Здравец“ и трета група „Смехурани“ по време на съвместно занимание",
  },
  {
    legacyPath: "/sabitiya/decata-po-sveta.html",
    slug: "2025-04-02-decata-po-sveta",
    date: "2025-04-02",
    titleOverride: "Децата по света – инициатива на група „Калинка“",
    summary:
      "Тематично занимание на група „Калинка“, посветено на толерантността, емпатията, сътрудничеството и уважението към различията между хората по света.",
    featured: false,
    coverAlt: "Занимание „Децата по света“ в група „Калинка“",
    bodyOverride: () =>
      [
        "Тематично занимание **„Децата по света“** на група **„Калинка“** с учители г-жа Ст. Иванова и г-жа А. Раева.",
        "> „Състраданието и толерантността не са знак за слабост, а знак за сила.“ — Далай Лама",
        "Толерантността и емпатията са важен фактор за социализацията и успешното интегриране на личността в обществото.",
        "Изграждаме взаимоотношения, основани на сътрудничество, взаимно разбиране и готовност за приемане на другите с техните възгледи, привички, нрави и особености – с уважение, любов и емпатия.",
      ].join("\n\n"),
  },
  {
    legacyPath: "/sabitiya/gosti-ot-chetvarta-grupa.html",
    slug: "2025-04-02-gosti-ot-chetvarta-grupa",
    date: "2025-04-02",
    titleOverride: "Гости от четвърта група",
    summary:
      "Трета група „Слънчице“ посрещна с усмивки гостите от четвърта група за съвместни игри и усвояване на правилата за движение по пътищата.",
    featured: false,
    coverAlt: "Трета група „Слънчице“ посреща гости от четвърта група",
  },
  {
    legacyPath: "/sabitiya/22-mart-den-na-vodata.html",
    slug: "2025-03-22-den-na-vodata",
    date: "2025-03-22",
    titleOverride: "22 март – Световен ден на водата",
    summary:
      "Децата от група „Слънчице“ отбелязаха 22 март – Деня на водата, със забавни опити, вълшебства и пролетни усмивки.",
    featured: false,
    coverAlt: "Децата от група „Слънчице“ отбелязват 22 март – Ден на водата",
  },
  {
    legacyPath: "/sabitiya/pozdrav-kam-rayon-ilinden.html",
    slug: "2024-12-19-pozdrav-kam-rayon-ilinden",
    date: "2024-12-19",
    titleOverride: "Коледен поздрав към район „Илинден“",
    summary:
      "На 19 декември 2024 г. децата от ДГ № 52 „Илинденче“ отправиха празничен коледен поздрав към администрацията на район „Илинден“.",
    featured: false,
    coverAlt:
      "Коледен поздрав на децата от ДГ № 52 „Илинденче“ към район „Илинден“",
  },
];

async function migrateEvents(
  homeCovers: Record<string, string>,
  manifestAssets: MediaAssetEntry[]
): Promise<number> {
  // Verify 100% parity with TIER_1_PAGE_REDIRECT_MAP /sabitiya/*.html entries
  const expectedEventDestinations = new Set(
    TIER_1_PAGE_REDIRECT_MAP.filter(([, dest]) =>
      dest.startsWith("/sabitiya/")
    ).map(([, dest]) => dest.replace(/^\/sabitiya\//, ""))
  );

  for (const spec of EVENT_SPECS) {
    if (!expectedEventDestinations.has(spec.slug)) {
      throw new Error(
        `Event slug "${spec.slug}" is not present in TIER_1_PAGE_REDIRECT_MAP!`
      );
    }
  }
  if (EVENT_SPECS.length !== expectedEventDestinations.size) {
    throw new Error(
      `Expected ${expectedEventDestinations.size} events from redirects.ts, got ${EVENT_SPECS.length}`
    );
  }

  // Clean up any stale files in content/events
  const eventsDir = path.join(CONTENT_DIR, "events");
  ensureDir(eventsDir);

  for (const spec of EVENT_SPECS) {
    const html = await fetchText(spec.legacyPath);
    const chunk = extractMainChunk(html);
    const liveH1 = normalizeBulgarianPunctuation(extractH1(chunk));
    const liveParagraphs = htmlToParagraphs(chunk).map(
      normalizeBulgarianPunctuation
    );
    const imgs = extractImagesFromChunk(chunk);
    const homeCover = homeCovers[spec.legacyPath];

    const title = spec.titleOverride ?? liveH1;
    const body = spec.bodyOverride
      ? spec.bodyOverride(liveParagraphs)
      : liveParagraphs.join("\n\n");

    const filePath = path.join(eventsDir, `${spec.slug}.mdx`);
    // Do NOT populate un-uploaded media.ilindenche.net URLs in coverImage/gallery yet
    // so local browser-qa has ZERO 404/broken image requests; store them in scripts/media-manifest.json
    writeMdxValidated(
      filePath,
      {
        title,
        date: spec.date,
        summary: spec.summary,
        featured: Boolean(spec.featured),
        coverAlt: spec.coverAlt,
        gallery: [],
      },
      body,
      eventFrontmatterSchema
    );

    // Record photos into media-manifest.json (deduplicating 60_0.jpg == 60_3.jpg)
    const eventPhotos: { url: string; role: "cover" | "gallery" }[] = [];
    const seenUrls = new Set<string>();

    if (homeCover && !homeCover.endsWith("/60_0.jpg")) {
      seenUrls.add(homeCover);
      eventPhotos.push({ url: homeCover, role: "cover" });
    }
    for (const imgUrl of imgs) {
      if (seenUrls.has(imgUrl)) continue;
      seenUrls.add(imgUrl);
      eventPhotos.push({
        url: imgUrl,
        role: eventPhotos.length === 0 ? "cover" : "gallery",
      });
    }

    eventPhotos.forEach((photo, idx) => {
      const ext = extFromUrl(photo.url);
      const r2Key = `events/${spec.slug}/${String(idx + 1).padStart(2, "0")}${ext}`;
      manifestAssets.push({
        id: `event-${spec.slug}-${String(idx + 1).padStart(2, "0")}`,
        kind: "event-photo",
        sourceUrl: photo.url,
        r2Key,
        cdnUrl: `${MEDIA_CDN}/${r2Key}`,
        contentType: mimeFromUrl(photo.url),
        sourcePage: spec.legacyPath,
        contentFile: `content/events/${spec.slug}.mdx`,
        role: photo.role,
        alt: `${spec.coverAlt} – снимка ${idx + 1}`,
      });
    });
  }

  return EVENT_SPECS.length;
}

// ---------------------------------------------------------------------------
// 4. Migrate all 3 Projects (content/projects/{silen-start,sofiya-sportuva,bdp}.mdx)
// ---------------------------------------------------------------------------

async function migrateProjects(
  manifestAssets: MediaAssetEntry[]
): Promise<number> {
  const [indexHtml, silenHtml, sportuvaHtml, bdpHtml] = await Promise.all([
    fetchText("/proekti/"),
    fetchText("/proekti/proekt.html"),
    fetchText("/proekti/proekt-sofiya-sportuva.html"),
    fetchText("/proekti/proekt-bdp.html"),
  ]);

  const indexChunk = extractMainChunk(indexHtml);
  const silenChunk = extractMainChunk(silenHtml);
  const sportuvaChunk = extractMainChunk(sportuvaHtml);
  const bdpChunk = extractMainChunk(bdpHtml);

  const silenParagraphs = htmlToParagraphs(silenChunk).map(
    normalizeBulgarianPunctuation
  );
  const sportuvaParagraphs = htmlToParagraphs(sportuvaChunk).map(
    normalizeBulgarianPunctuation
  );
  const bdpParagraphs = htmlToParagraphs(bdpChunk).map(
    normalizeBulgarianPunctuation
  );

  // 1. Силен старт (consolidating /proekti/ + /proekti/proekt.html, dropping 3 broken Google Drive <img>)
  const silenBody = [
    ...silenParagraphs.filter((p) => !/^Уважаеми родители,?$/i.test(p)),
    "### Основни направления в детската градина",
    "- Допълнителна подкрепа за личностно развитие на децата с участието на психолог, логопед и ресурсен учител.\n- Интензивна работа и партньорски срещи със семействата за плавна адаптация и активно участие в живота на детската градина.\n- Обучения и обмяна на добри практики за педагогическите специалисти за създаване на подкрепяща среда за учене чрез игра.",
  ].join("\n\n");

  writeMdxValidated(
    path.join(CONTENT_DIR, "projects", "silen-start.mdx"),
    {
      title: "Проект „Силен старт“ (BG05SFPR001-1.003-0001)",
      shortTitle: "Силен старт",
      status: "active",
      period: "2024 – 2029",
      fundingSource:
        "Министерство на образованието и науката – Програма „Образование“ 2021 – 2027, съфинансирана от Европейския съюз",
      summary:
        "Национален проект на МОН за подпомагане на ранното детско развитие, приобщаващото образование, работата с родителите и квалификацията на педагогическия екип.",
      coverAlt: "Дейности по проект „Силен старт“ в ДГ № 52 „Илинденче“",
      gallery: [],
    },
    silenBody,
    projectFrontmatterSchema
  );

  // Collect valid non-Drive images for Силен старт (52_1.jpg + viber photos from /proekti/)
  const silenImages = [
    ...extractImagesFromChunk(silenChunk),
    ...extractImagesFromChunk(indexChunk).filter((u) =>
      u.includes("viber_")
    ),
  ];
  const uniqueSilenImages = [...new Set(silenImages.map((u) => u.split("?")[0]))];
  uniqueSilenImages.forEach((url, idx) => {
    const ext = extFromUrl(url);
    const r2Key = `projects/silen-start/${String(idx + 1).padStart(2, "0")}${ext}`;
    manifestAssets.push({
      id: `project-silen-start-${String(idx + 1).padStart(2, "0")}`,
      kind: "project-photo",
      sourceUrl: url,
      r2Key,
      cdnUrl: `${MEDIA_CDN}/${r2Key}`,
      contentType: mimeFromUrl(url),
      sourcePage: "/proekti/",
      contentFile: "content/projects/silen-start.mdx",
      role: idx === 0 ? "cover" : "gallery",
      alt: `Дейности по проект „Силен старт“ в ДГ № 52 „Илинденче“ – снимка ${idx + 1}`,
    });
  });

  // 2. София спортува (merging full /proekti/proekt-sofiya-sportuva.html + fitness playground note from /proekti/)
  const sportuvaCleaned = sportuvaParagraphs.map((p) =>
    p.replace("реалзация", "реализация").replace("плащадки", "площадки")
  );
  const sportuvaBody = [
    "### Втора поредна година: „Спортуваме по всяко време и на всяко място“",
    sportuvaCleaned[1] ??
      "След успешната реализация на проектни дейности, изграждането на иновативна спортна площадка и организирането на спортен празник през 2024/2025 учебна година, ДГ № 52 „Илинденче“ разработи нова инициатива под наслов „Спортуваме по всяко време и на всяко място“ за изграждане на фитнес площадки в двете ни сгради.",
    "### „Аз обичам природата“ (23.09.2025 г.)",
    ...sportuvaCleaned.slice(3, 6),
    "### „Мамо, тате – вижте какво мога!“",
    "Тържественото откриване на двете фитнес площадки беше съпроводено от вълнуващи спортни празници пред родителите на децата. Малките участници показаха затвърдени умения в подвижните игри, опознаха новите фитнес съоръжения и научиха как правилно и безопасно да ги използват.",
    "### Посещение на конна база (14.10.2025 г.)",
    ...sportuvaCleaned.slice(7),
  ]
    .filter(Boolean)
    .join("\n\n");

  writeMdxValidated(
    path.join(CONTENT_DIR, "projects", "sofiya-sportuva.mdx"),
    {
      title: "Проект „София спортува“ – „Спортуваме по всяко време и на всяко място“",
      shortTitle: "София спортува",
      status: "active",
      period: "2024 – 2026",
      fundingSource: "Програма „София спортува“ на Столична община",
      summary:
        "Спортни празници, изграждане на детски фитнес площадки в Сграда 1 и Сграда 2, ориентиране сред природата и посещение на конна база.",
      coverAlt: "Спортни занимания по проект „София спортува“ в ДГ № 52 „Илинденче“",
      gallery: [],
    },
    sportuvaBody,
    projectFrontmatterSchema
  );

  // Deduplicate 53_1.jpg (dup of 16_2.jpg) & a-2.jpg (dup of 16_1.jpg) -> keep 53_1..5 + 16_1, 16_3
  const sportuvaImages = [
    ...extractImagesFromChunk(sportuvaChunk),
    `${LIVE_ORIGIN}/images/16_1.jpg`,
    `${LIVE_ORIGIN}/images/16_3.jpg`,
  ];
  sportuvaImages.forEach((url, idx) => {
    const ext = extFromUrl(url);
    const r2Key = `projects/sofiya-sportuva/${String(idx + 1).padStart(2, "0")}${ext}`;
    manifestAssets.push({
      id: `project-sofiya-sportuva-${String(idx + 1).padStart(2, "0")}`,
      kind: "project-photo",
      sourceUrl: url,
      r2Key,
      cdnUrl: `${MEDIA_CDN}/${r2Key}`,
      contentType: mimeFromUrl(url),
      sourcePage: "/proekti/proekt-sofiya-sportuva.html",
      contentFile: "content/projects/sofiya-sportuva.mdx",
      role: idx === 0 ? "cover" : "gallery",
      alt: `Спортни дейности по проект „София спортува“ – снимка ${idx + 1}`,
    });
  });

  // 3. БДП (kept as status: "archived" matching tests/content-loaders.test.ts)
  const bdpBody = [
    "На **19.11.2025 г.** в **ДГ № 52 „Илинденче“** се проведе вълнуващо събитие по Националната програма за безопасност на движението по пътищата (НП БДП) **„Играем и се учим – безопасността е наш приоритет“**.",
    ...bdpParagraphs.slice(2),
  ]
    .filter(Boolean)
    .join("\n\n");

  writeMdxValidated(
    path.join(CONTENT_DIR, "projects", "bdp.mdx"),
    {
      title:
        "Национална програма „Безопасност на движението по пътищата“ (БДП)",
      shortTitle: "БДП",
      status: "archived",
      period: "2025",
      fundingSource: "Министерство на образованието и науката (НП БДП)",
      summary:
        "Инициатива „Играем и се учим – безопасността е наш приоритет“ с тематични проигравания, викторини, демонстрации и среща с пътен полицай.",
      coverAlt:
        "Обучително занимание по безопасност на движението по пътищата (БДП) в ДГ № 52 „Илинденче“",
      gallery: [],
    },
    bdpBody,
    projectFrontmatterSchema
  );

  const bdpImages = extractImagesFromChunk(bdpChunk);
  bdpImages.forEach((url, idx) => {
    const ext = extFromUrl(url);
    const r2Key = `projects/bdp/${String(idx + 1).padStart(2, "0")}${ext}`;
    manifestAssets.push({
      id: `project-bdp-${String(idx + 1).padStart(2, "0")}`,
      kind: "project-photo",
      sourceUrl: url,
      r2Key,
      cdnUrl: `${MEDIA_CDN}/${r2Key}`,
      contentType: mimeFromUrl(url),
      sourcePage: "/proekti/proekt-bdp.html",
      contentFile: "content/projects/bdp.mdx",
      role: idx === 0 ? "cover" : "gallery",
      alt: `Занимание по проект БДП в ДГ № 52 „Илинденче“ – снимка ${idx + 1}`,
    });
  });

  return 3;
}

// ---------------------------------------------------------------------------
// 5. Migrate all 11 ClassroomGroups (content/groups/grupa-*.json)
// ---------------------------------------------------------------------------

interface GroupSpec {
  slug: string;
  name: string;
  ageUnit: "nursery" | "kindergarten";
  ageGroupLabel: string;
  building: BuildingId;
  motto: string;
  description: string;
  order: number;
}

const GROUP_SPECS: readonly GroupSpec[] = [
  {
    slug: "grupa-mecho-puh",
    name: "Група „Мечо Пух“",
    ageUnit: "nursery",
    ageGroupLabel: "Яслена група",
    building: "building-2",
    motto: "Колкото повече, толкова повече усмивки и приятелства!",
    description:
      "Яслена група в Сграда 2 (ул. „Кукуш“ № 15) за деца от 2 до 3 години с фокус върху спокойната адаптация, здравето, хигиената и ранното двигателно развитие.",
    order: 1,
  },
  {
    slug: "grupa-zvezdichka",
    name: "Група „Звездичка“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-1",
    motto: "Всяко дете блести със своя неповторима светлина.",
    description:
      "Градинска група в Сграда 1 (ул. „Пловдив“ № 25), насърчаваща любознателността, самостоятелността, творчеството и приятелството.",
    order: 2,
  },
  {
    slug: "grupa-zdravec",
    name: "Група „Здравец“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-1",
    motto: "Здрави, уверени и готови за нови открития!",
    description:
      "Градинска група в Сграда 1 (ул. „Пловдив“ № 25) с активни познавателни занимания, грижа за природата и игри на открито.",
    order: 3,
  },
  {
    slug: "grupa-pinokio",
    name: "Група „Пинокио“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-1",
    motto: "С добро сърце, честност и смелост напред!",
    description:
      "Градинска група в Сграда 1 (ул. „Пловдив“ № 25), която съчетава приказния свят с уверена подготовка за училище и празнични изяви.",
    order: 4,
  },
  {
    slug: "grupa-smehurani",
    name: "Група „Смехурани“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-1",
    motto: "Смехът е най-краткият път към знанието.",
    description:
      "Градинска група в Сграда 1 (ул. „Пловдив“ № 25), изпълнена с приказни проекти, рисуване, музика и подвижни игри.",
    order: 5,
  },
  {
    slug: "grupa-cvete",
    name: "Група „Цвете“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-1",
    motto: "Растем с обич, търпение и уважение към природата.",
    description:
      "Градинска група в Сграда 1 (ул. „Пловдив“ № 25) с топла атмосфера, творчески работилници и ежедневни игри на двора.",
    order: 6,
  },
  {
    slug: "grupa-bonboncheta",
    name: "Група „Бонбончета“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-2",
    motto: "Малки стъпки към големия свят с много грижа и топлина.",
    description:
      "Градинска група в Сграда 2 (ул. „Кукуш“ № 15) с просторна занималня, индивидуален подход и богата учебно-игрова среда.",
    order: 7,
  },
  {
    slug: "grupa-delfin",
    name: "Група „Делфин“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-2",
    motto: "Заедно плуваме смело към нови знания и умения.",
    description:
      "Градинска група в Сграда 2 (ул. „Кукуш“ № 15), известна със своите творчески семейни работилници и активни занимания.",
    order: 8,
  },
  {
    slug: "grupa-kalinka",
    name: "Група „Калинка“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-2",
    motto: "Любознателни, смели и винаги готови за нови открития.",
    description:
      "Градинска група в Сграда 2 (ул. „Кукуш“ № 15) с акцент върху социалните умения, толерантността, творчеството и игрите на открито.",
    order: 9,
  },
  {
    slug: "grupa-kambanka",
    name: "Група „Камбанка“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-2",
    motto: "Звънлив смях, музика и радост във всяка игра.",
    description:
      "Градинска група в Сграда 2 (ул. „Кукуш“ № 15), насърчаваща речевото развитие, музикалността и приятелството.",
    order: 10,
  },
  {
    slug: "grupa-slanchice",
    name: "Група „Слънчице“",
    ageUnit: "kindergarten",
    ageGroupLabel: "Градинска група",
    building: "building-2",
    motto: "С усмивка и светлина посрещаме всеки нов ден.",
    description:
      "Градинска група в Сграда 2 (ул. „Кукуш“ № 15), в която децата опознават света чрез игра, опити, музика и приказки.",
    order: 11,
  },
];

function normalizeStaffRole(rawRole: string): string {
  const lower = rawRole.trim().toLocaleLowerCase("bg");
  if (lower.includes("старши")) return "Старши учител";
  if (lower.includes("мед")) return "Медицинска сестра";
  if (lower.includes("пом")) return "Помощник-възпитател";
  if (lower.includes("учител")) return "Учител";
  return rawRole.trim();
}

function parseGroupTeachers(paragraphs: string[]): GroupTeacher[] {
  const teachers: GroupTeacher[] = [];
  for (const line of paragraphs) {
    const match = /^(.+?)\s*[-–—]\s*(.+)$/.exec(line);
    if (!match) continue;
    const name = match[1].trim();
    const role = normalizeStaffRole(match[2]);
    if (name && role) {
      teachers.push({ name, role });
    }
  }
  return teachers;
}

async function migrateGroups(): Promise<number> {
  const groupsDir = path.join(CONTENT_DIR, "groups");
  ensureDir(groupsDir);

  for (const spec of GROUP_SPECS) {
    const html = await fetchText(`/ekip/${spec.slug}.html`);
    const chunk = extractMainChunk(html);
    const paragraphs = htmlToParagraphs(chunk);
    const teachers = parseGroupTeachers(paragraphs);

    writeJsonValidated(
      path.join(groupsDir, `${spec.slug}.json`),
      {
        name: spec.name,
        ageUnit: spec.ageUnit,
        ageGroupLabel: spec.ageGroupLabel,
        building: spec.building,
        teachers,
        motto: spec.motto,
        description: spec.description,
        order: spec.order,
      },
      classroomGroupFileSchema
    );
  }

  return GROUP_SPECS.length;
}

// ---------------------------------------------------------------------------
// 6. Migrate Gallery Album (content/albums/decata-ot-chetvarta-grupa-zdravec.json)
// ---------------------------------------------------------------------------

async function migrateAlbums(
  manifestAssets: MediaAssetEntry[]
): Promise<number> {
  const html = await fetchText(
    "/gallery/decata-ot-chetvarta-grupa-zdravec.html"
  );
  const chunk = extractMainChunk(html);
  const imgs = extractImagesFromChunk(chunk);

  writeJsonValidated(
    path.join(CONTENT_DIR, "albums", "decata-ot-chetvarta-grupa-zdravec.json"),
    {
      title: "Децата от четвърта група „Здравец“",
      date: "2025-04-02",
      description:
        "С радост посрещнахме нашите приятели от трета група „Смехурани“! Заедно научихме повече за безопасността и правилата за движение. Учихме, играхме и се забавлявахме!",
      coverAlt:
        "Съвместно занимание на децата от четвърта група „Здравец“ и трета група „Смехурани“",
      photos: [],
    },
    galleryAlbumFileSchema
  );

  // Deduplication note: g-1..g-5.jpg on the legacy site are exact duplicates of
  // 29_1..4,6.jpg from 2025-04-02-uchihme-igrahme-i-se-zabavlyavahme; record them
  // in manifest pointing cleanly to canonical album R2 keys for upload-to-r2.ts.
  const orderedImgs = [...imgs].reverse();
  orderedImgs.forEach((url, idx) => {
    const ext = extFromUrl(url);
    const r2Key = `albums/decata-ot-chetvarta-grupa-zdravec/${String(idx + 1).padStart(2, "0")}${ext}`;
    manifestAssets.push({
      id: `album-zdravec-${String(idx + 1).padStart(2, "0")}`,
      kind: "album-photo",
      sourceUrl: url,
      r2Key,
      cdnUrl: `${MEDIA_CDN}/${r2Key}`,
      contentType: mimeFromUrl(url),
      sourcePage: "/gallery/decata-ot-chetvarta-grupa-zdravec.html",
      contentFile: "content/albums/decata-ot-chetvarta-grupa-zdravec.json",
      role: idx === 0 ? "cover" : "gallery",
      alt: `Децата от четвърта група „Здравец“ – снимка ${idx + 1}`,
      notes:
        "Legacy duplicate of 29_*.jpg from 2025-04-02-uchihme-igrahme-i-se-zabavlyavahme",
    });
  });

  return 1;
}

// ---------------------------------------------------------------------------
// 7. Migrate ALL 36 legacy downloadable files + 2 Google Drive PDFs + statutory entries
// ---------------------------------------------------------------------------

interface DocumentSpec {
  slug: string;
  title: string;
  category: DocumentCategory;
  publishedDate: string;
  schoolYear?: string;
  description?: string;
  r2Path?: string;
  externalUrl?: string;
  archived: boolean;
  accessibilitySummary?: string;
  legacyDownloadId?: number;
  legacySourceUrl?: string;
  sourcePage?: string;
}

const UPLOADS_MODEL_URL = `${LIVE_ORIGIN}/uploads/${encodeURIComponent(
  "Модел за работа със семействата и правила за адаптация на децата в периода на преход от семейната среда към условията на детска градина.pdf"
)}`;

const UPLOADS_AGREEMENT_URL = `${LIVE_ORIGIN}/uploads/${encodeURIComponent(
  "Споразумение за възпитание, социализиране, обучение и отглеждане на дете ДГ № 52 ИЛИНДЕНЧЕ(3)(1).pdf"
)
  .replace(/\(/g, "%28")
  .replace(/\)/g, "%29")}`;

const GDRIVE_YASLA_ID = "1l1wDp0DAXPrvZOC1H24bDie-2wRMJJmx";
const GDRIVE_PARVA_ID = "1MdnT7JJx9qjCAxY1mw78gOk2YE3mESMB";

async function migrateDocuments(
  manifestAssets: MediaAssetEntry[]
): Promise<number> {
  // Scrape the live Public Council composition so obshtestven-savet has real data
  const councilHtml = await fetchText("/dokumenti/obshtestven-savet.html");
  const councilLines = htmlToParagraphs(extractMainChunk(councilHtml)).map(
    normalizeBulgarianPunctuation
  );
  const councilSummary =
    councilLines.length > 0
      ? councilLines.join(" ")
      : "Постоянен състав (2026/2027 г.): Председател – Любка Павлова; Представител на финансиращия орган – Милена Лъчезарова, гл. експерт в отдел ОКСМД; Членове: Людмил Пинев, Теодор Велинов, Пламена Христова, Анжелина Георгиева, Методи Цоньовски. Резервен състав: Иво Андров, Кръстина Радева, Тодор Илиев.";

  const documents: DocumentSpec[] = [
    // --- Административни (5 legacy PDFs + 1 archived workshop PPTX) ---
    {
      slug: "strategiya-2026-2029",
      title: "Стратегия за развитие на ДГ № 52 „Илинденче“ (2026 – 2029 г.)",
      category: "administrativni",
      publishedDate: "2026-10-29",
      schoolYear: "2026/2027",
      description:
        "Стратегически цели, програмна система и приоритети за развитие на ДГ № 52 „Илинденче“ за периода 2026 – 2029 г.",
      r2Path: "/documents/strategiya-2026-2029.pdf",
      archived: false,
      accessibilitySummary:
        "Стратегия за развитие на детската градина за периода 2026–2029 г. Забележка: при миграцията е установено, че старият файл съвпада по съдържание с Етичния кодекс – подлежи на потвърждение от администрацията.",
      legacyDownloadId: 168,
      sourcePage: "/dokumenti/administrativni.html",
    },
    {
      slug: "pravilnik-za-deynostta-2026-2027",
      title: "Правилник за дейността на ДГ № 52 „Илинденче“ (2026/2027 г.)",
      category: "administrativni",
      publishedDate: "2026-10-29",
      schoolYear: "2026/2027",
      description:
        "Устройство, вътрешен ред, права и задължения на децата, родителите и педагогическия екип за учебната 2026/2027 г.",
      r2Path: "/documents/pravilnik-za-deynostta-2026-2027.pdf",
      archived: false,
      accessibilitySummary:
        "Официален правилник за дейността на ДГ № 52 „Илинденче“ за учебната 2026/2027 г., уреждащ приема, дневната организация, безопасността и партньорството с родителите.",
      legacyDownloadId: 169,
      sourcePage: "/dokumenti/administrativni.html",
    },
    {
      slug: "etichen-kodeks-2026-2027",
      title: "Етичен кодекс на ДГ № 52 „Илинденче“ (2026/2027 г.)",
      category: "administrativni",
      publishedDate: "2026-10-29",
      schoolYear: "2026/2027",
      description:
        "Етични норми и стандарти на поведение на работещите с деца в ДГ № 52 „Илинденче“ за учебната 2026/2027 г.",
      r2Path: "/documents/etichen-kodeks-2026-2027.pdf",
      archived: false,
      accessibilitySummary:
        "Етичен кодекс на общността на ДГ № 52 „Илинденче“ за учебната 2026/2027 г. При миграцията е отбелязано съвпадение със стария файл за Стратегията – подлежи на потвърждение от администрацията.",
      legacyDownloadId: 170,
      sourcePage: "/dokumenti/administrativni.html",
    },
    {
      slug: "strategiya-2023-2028",
      title: "Стратегия за развитие на ДГ № 52 „Илинденче“ (2023 – 2028 г.)",
      category: "administrativni",
      publishedDate: "2024-09-15",
      schoolYear: "2023/2028",
      description:
        "Предходна стратегия за развитие на детската градина (заменена от Стратегия 2026 – 2029 г.).",
      r2Path: "/documents/strategiya-2023-2028.pdf",
      archived: true,
      legacyDownloadId: 4,
      sourcePage: "/dokumenti/",
    },
    {
      slug: "pravilnik-za-deynostta-2024-2025",
      title: "Правилник за дейността на ДГ № 52 „Илинденче“ (2024/2025 г.)",
      category: "administrativni",
      publishedDate: "2024-09-15",
      schoolYear: "2024/2025",
      description:
        "Предходен правилник за дейността (заменен от Правилника за учебната 2026/2027 г.).",
      r2Path: "/documents/pravilnik-za-deynostta-2024-2025.pdf",
      archived: true,
      legacyDownloadId: 5,
      sourcePage: "/dokumenti/",
    },
    {
      slug: "agresiyata-i-tolerantnost-2025",
      title:
        "Презентация от тренинг за родители „Агресията и/или толерантност“ (НП „Без агресия“)",
      category: "administrativni",
      publishedDate: "2025-05-19",
      schoolYear: "2024/2025",
      description:
        "Материали (PPTX) от тренинга за родители, проведен на 19.05.2025 г. в Сграда 2 по НП „Без агресия за сигурна образователна среда“.",
      r2Path: "/documents/agresiyata-i-tolerantnost.pptx",
      archived: true,
      accessibilitySummary:
        "Презентация във формат PowerPoint (.pptx) за ранното разпознаване и ограничаване на проявите на агресия в детска възраст и изграждане на среда на уважение и сътрудничество.",
      legacyDownloadId: 17,
      sourcePage: "/za-roditelite/praznichen-kalendar.html",
    },

    // --- Бланки (2 active PDFs) ---
    {
      slug: "zayavlenie-otsastvie-ii-iv-grupa",
      title:
        "Заявление за отсъствие по семейни причини (II – IV възрастова група)",
      category: "blanki",
      publishedDate: "2026-09-01",
      schoolYear: "2026/2027",
      description:
        "Образец на заявление за отсъствие на дете по уважителни семейни причини за децата от II, III и IV група (звено Детска градина).",
      r2Path: "/documents/zayavlenie-otsastvie-ii-iv-grupa.pdf",
      archived: false,
      legacyDownloadId: 178,
      sourcePage: "/dokumenti/blanki.html",
    },
    {
      slug: "zayavlenie-otsastvie-yaslena-i-grupa",
      title:
        "Заявление за отсъствие по семейни причини (Яслена и I възрастова група)",
      category: "blanki",
      publishedDate: "2026-09-01",
      schoolYear: "2026/2027",
      description:
        "Образец на заявление за отсъствие на дете по семейни причини за децата в звено Ясла и I група.",
      r2Path: "/documents/zayavlenie-otsastvie-yaslena-i-grupa.pdf",
      archived: false,
      legacyDownloadId: 179,
      sourcePage: "/dokumenti/blanki.html",
    },

    // --- Бюджет и отчети (10 PDFs: active 2025–2026, archived 2023–2024) ---
    {
      slug: "otchet-q3-2026",
      title: "Отчет за изпълнението на бюджета – III тримесечие 2026 г.",
      category: "byudzhet-i-otcheti",
      publishedDate: "2026-10-15",
      schoolYear: "2026",
      description:
        "Тримесечен отчет за касовото изпълнение на делегирания бюджет на ДГ № 52 „Илинденче“ към 30.09.2026 г.",
      r2Path: "/documents/otchet-q3-2026.pdf",
      archived: false,
      accessibilitySummary:
        "Сканиран счетоводен отчет за изпълнението на бюджета за третото тримесечие на 2026 г. При нужда от справка в достъпен табличен формат можете да се обърнете към администрацията.",
      legacyDownloadId: 171,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },
    {
      slug: "otchet-q2-2026",
      title: "Отчет за изпълнението на бюджета – II тримесечие 2026 г.",
      category: "byudzhet-i-otcheti",
      publishedDate: "2026-07-15",
      schoolYear: "2026",
      description:
        "Тримесечен отчет за касовото изпълнение на делегирания бюджет на ДГ № 52 „Илинденче“ към 30.06.2026 г.",
      r2Path: "/documents/otchet-q2-2026.pdf",
      archived: false,
      legacyDownloadId: 162,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },
    {
      slug: "otchet-q3-2025",
      title: "Отчет за изпълнението на бюджета – III тримесечие 2025 г.",
      category: "byudzhet-i-otcheti",
      publishedDate: "2025-10-15",
      schoolYear: "2025",
      description:
        "Тримесечен отчет за изпълнението на бюджета на ДГ № 52 „Илинденче“ към 30.09.2025 г.",
      r2Path: "/documents/otchet-q3-2025.pdf",
      archived: false,
      legacyDownloadId: 98,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },
    {
      slug: "otchet-q2-2025",
      title: "Отчет за изпълнението на бюджета – II тримесечие 2025 г.",
      category: "byudzhet-i-otcheti",
      publishedDate: "2025-07-15",
      schoolYear: "2025",
      description:
        "Тримесечен отчет за изпълнението на бюджета на ДГ № 52 „Илинденче“ към 30.06.2025 г.",
      r2Path: "/documents/otchet-q2-2025.pdf",
      archived: false,
      legacyDownloadId: 58,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },
    {
      slug: "otchet-q1-2025",
      title: "Отчет за изпълнението на бюджета – I тримесечие 2025 г.",
      category: "byudzhet-i-otcheti",
      publishedDate: "2025-04-15",
      schoolYear: "2025",
      description:
        "Тримесечен отчет за изпълнението на бюджета на ДГ № 52 „Илинденче“ към 31.03.2025 г.",
      r2Path: "/documents/otchet-q1-2025.pdf",
      archived: false,
      legacyDownloadId: 48,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },
    {
      slug: "otchet-q4-2024",
      title: "Отчет за изпълнението на бюджета – IV тримесечие 2024 г.",
      category: "byudzhet-i-otcheti",
      publishedDate: "2025-01-15",
      schoolYear: "2024",
      description:
        "Годишен (IV тримесечие) отчет за касовото изпълнение на бюджета на ДГ № 52 „Илинденче“ за 2024 г.",
      r2Path: "/documents/otchet-q4-2024.pdf",
      archived: true,
      legacyDownloadId: 11,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },
    {
      slug: "otchet-q3-2024",
      title: "Отчет за изпълнението на бюджета – III тримесечие 2024 г.",
      category: "byudzhet-i-otcheti",
      publishedDate: "2024-10-15",
      schoolYear: "2024",
      description:
        "Тримесечен отчет за касовото изпълнение на бюджета към 30.09.2024 г.",
      r2Path: "/documents/otchet-q3-2024.pdf",
      archived: true,
      legacyDownloadId: 10,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },
    {
      slug: "otchet-q2-2024",
      title: "Отчет за изпълнението на бюджета – II тримесечие 2024 г.",
      category: "byudzhet-i-otcheti",
      publishedDate: "2024-07-15",
      schoolYear: "2024",
      description:
        "Тримесечен отчет за касовото изпълнение на бюджета към 30.06.2024 г.",
      r2Path: "/documents/otchet-q2-2024.pdf",
      archived: true,
      legacyDownloadId: 9,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },
    {
      slug: "otchet-q1-2024",
      title: "Отчет за изпълнението на бюджета – I тримесечие 2024 г.",
      category: "byudzhet-i-otcheti",
      publishedDate: "2024-04-15",
      schoolYear: "2024",
      description:
        "Тримесечен отчет за касовото изпълнение на бюджета към 31.03.2024 г.",
      r2Path: "/documents/otchet-q1-2024.pdf",
      archived: true,
      legacyDownloadId: 8,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },
    {
      slug: "byudzhet-2023-2024",
      title: "Утвърден бюджет на ДГ № 52 „Илинденче“ (2023/2024 г.)",
      category: "byudzhet-i-otcheti",
      publishedDate: "2024-03-15",
      schoolYear: "2023/2024",
      description:
        "Архивен утвърден делегиран бюджет на детската градина за 2023/2024 г.",
      r2Path: "/documents/byudzhet-2023-2024.pdf",
      archived: true,
      legacyDownloadId: 7,
      sourcePage: "/dokumenti/byudzhet-i-otcheti.html",
    },

    // --- Допълнителни образователни дейности (7 PDFs: 5 active 2026 + 2 archived 2025) ---
    {
      slug: "zapoved-dod-2026-10-12",
      title:
        "Заповед от 12.10.2026 г. за резултати от конкурс за допълнителни образователни дейности",
      category: "dopalnitelni-obrazovatelni-deynosti",
      publishedDate: "2026-10-12",
      schoolYear: "2026/2027",
      description:
        "Заповед на директора за определяне на класираните изпълнители на допълнителни образователни дейности за учебната 2026/2027 г.",
      r2Path: "/documents/zapoved-dod-2026-10-12.pdf",
      archived: false,
      legacyDownloadId: 167,
      sourcePage: "/dokumenti/dopalnitelni-obrazovatelni-deynosti.html",
    },
    {
      slug: "protokol-1-dod-2026",
      title:
        "Протокол № 1 (вх. № 31/12.10.2026 г.) – резултати от конкурс ДОД „Приложни изкуства“ и „Английски език“",
      category: "dopalnitelni-obrazovatelni-deynosti",
      publishedDate: "2026-10-12",
      schoolYear: "2026/2027",
      description:
        "Протокол на конкурсната комисия с оценки и класиране на кандидатите по „Приложни изкуства“ и „Английски език“.",
      r2Path: "/documents/protokol-1-dod-2026.pdf",
      archived: false,
      accessibilitySummary:
        "Сканиран протокол на комисията с резултатите от конкурса за допълнителни образователни дейности „Приложни изкуства“ и „Английски език“ (15.3 MB).",
      legacyDownloadId: 166,
      sourcePage: "/dokumenti/dopalnitelni-obrazovatelni-deynosti.html",
    },
    {
      slug: "obyava-dod-prilozhni-izkustva-2026",
      title: "Обява за конкурс ДОД „Приложни изкуства“ (2026/2027 г.)",
      category: "dopalnitelni-obrazovatelni-deynosti",
      publishedDate: "2026-09-28",
      schoolYear: "2026/2027",
      description:
        "Обява и условия за провеждане на конкурс за допълнителна образователна дейност „Приложни изкуства“.",
      r2Path: "/documents/obyava-dod-prilozhni-izkustva-2026.pdf",
      archived: false,
      legacyDownloadId: 165,
      sourcePage: "/dokumenti/dopalnitelni-obrazovatelni-deynosti.html",
    },
    {
      slug: "obyava-dod-angliyski-ezik-2026",
      title: "Обява за конкурс ДОД „Английски език“ (2026/2027 г.)",
      category: "dopalnitelni-obrazovatelni-deynosti",
      publishedDate: "2026-09-28",
      schoolYear: "2026/2027",
      description:
        "Обява и условия за провеждане на конкурс за допълнителна образователна дейност „Английски език“.",
      r2Path: "/documents/obyava-dod-angliyski-ezik-2026.pdf",
      archived: false,
      legacyDownloadId: 164,
      sourcePage: "/dokumenti/dopalnitelni-obrazovatelni-deynosti.html",
    },
    {
      slug: "pridruzhitelno-pismo-dod-2026",
      title: "Придружително писмо – конкурс ДОД (2026/2027 г.)",
      category: "dopalnitelni-obrazovatelni-deynosti",
      publishedDate: "2026-09-28",
      schoolYear: "2026/2027",
      description:
        "Придружително писмо към обявите за допълнителни образователни дейности за учебната 2026/2027 г.",
      r2Path: "/documents/pridruzhitelno-pismo-dod-2026.pdf",
      archived: false,
      legacyDownloadId: 163,
      sourcePage: "/dokumenti/dopalnitelni-obrazovatelni-deynosti.html",
    },
    {
      slug: "zapoved-dod-folknetika-2025",
      title: "Резултати от конкурс ДОД „Фолкнетика“ – Заповед (2025/2026 г.)",
      category: "dopalnitelni-obrazovatelni-deynosti",
      publishedDate: "2025-09-05",
      schoolYear: "2025/2026",
      description:
        "Заповед на директора с резултатите от конкурса за допълнителна образователна дейност „Фолкнетика“ за 2025/2026 г.",
      r2Path: "/documents/zapoved-dod-folknetika-2025.pdf",
      archived: true,
      legacyDownloadId: 67,
      sourcePage: "/dokumenti/dopalnitelni-obrazovatelni-deynosti.html",
    },
    {
      slug: "obyava-dod-folknetika-2025",
      title: "Обява за конкурс ДОД „Фолкнетика“ (2025/2026 г.)",
      category: "dopalnitelni-obrazovatelni-deynosti",
      publishedDate: "2025-08-19",
      schoolYear: "2025/2026",
      description:
        "Обява за провеждане на конкурс за допълнителна образователна дейност „Фолкнетика“ (публикувана и към събитието от август 2025 г.).",
      r2Path: "/documents/obyava-dod-folknetika-2025.pdf",
      archived: true,
      legacyDownloadId: 57,
      sourcePage: "/sabitiya/o.html",
    },

    // --- Документи при постъпване (2 legacy /uploads PDFs + 2 Google Drive admissions PDFs + kg.sofia.bg link) ---
    {
      slug: "sporazumenie-vazpitanie-obuchenie-dg-52",
      title:
        "Споразумение за възпитание, социализиране, обучение и отглеждане на дете в ДГ № 52 „Илинденче“",
      category: "dokumenti-pri-postapvane",
      publishedDate: "2026-09-06",
      schoolYear: "2026/2027",
      description:
        "Стандартно споразумение между ДГ № 52 „Илинденче“ и родителите, което се попълва при записване на детето.",
      r2Path: "/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf",
      archived: false,
      legacySourceUrl: UPLOADS_AGREEMENT_URL,
      sourcePage: "/za-roditelite/priem.html",
    },
    {
      slug: "model-rabota-semeystvata-adaptatsiya",
      title:
        "Модел за работа със семействата и правила за адаптация на децата в периода на преход",
      category: "dokumenti-pri-postapvane",
      publishedDate: "2026-09-06",
      schoolYear: "2026/2027",
      description:
        "Насоки и правила за плавния преход на децата от семейната среда към условията на детската градина и партньорството с родителите.",
      r2Path: "/documents/model-rabota-semeystvata-adaptatsiya.pdf",
      archived: false,
      legacySourceUrl: UPLOADS_MODEL_URL,
      sourcePage: "/za-roditelite/priem.html",
    },
    {
      slug: "neobhodimi-dokumenti-priem-yasla",
      title: "Необходими документи и изследвания за прием в яслена група",
      category: "dokumenti-pri-postapvane",
      publishedDate: "2026-09-01",
      schoolYear: "2026/2027",
      description:
        "Официален списък с медицинските изследвания и документи за постъпване в яслена група „Мечо Пух“ (прехвърлен от Google Drive на собствен архив).",
      r2Path: "/documents/neobhodimi-dokumenti-priem-yasla.pdf",
      archived: false,
      legacySourceUrl: `https://drive.google.com/uc?export=download&id=${GDRIVE_YASLA_ID}`,
      sourcePage: "/za-roditelite/priem.html",
    },
    {
      slug: "neobhodimi-dokumenti-priem-parva-grupa",
      title:
        "Необходими документи и изследвания за прием в първа възрастова група",
      category: "dokumenti-pri-postapvane",
      publishedDate: "2026-09-01",
      schoolYear: "2026/2027",
      description:
        "Официален списък с медицинските изследвания и документи за постъпване в първа градинска група (прехвърлен от Google Drive на собствен архив).",
      r2Path: "/documents/neobhodimi-dokumenti-priem-parva-grupa.pdf",
      archived: false,
      legacySourceUrl: `https://drive.google.com/uc?export=download&id=${GDRIVE_PARVA_ID}`,
      sourcePage: "/za-roditelite/priem.html",
    },
    {
      slug: "priem-isodz-kg-sofia",
      title:
        "Информационна система за обслужване на детските заведения (ИСОДЗ – kg.sofia.bg)",
      category: "dokumenti-pri-postapvane",
      publishedDate: "2026-01-15",
      schoolYear: "2026/2027",
      description:
        "Официален портал на Столична община за кандидатстване, класиране и календар на приема в детските градини и ясли.",
      externalUrl: "https://kg.sofia.bg/",
      archived: false,
    },

    // --- Обществен съвет (real scraped 2026/2027 roster) ---
    {
      slug: "obshtestven-savet-2026-2027",
      title: "Актуален състав на Обществения съвет към ДГ № 52 „Илинденче“ (2026/2027 г.)",
      category: "obshtestven-savet",
      publishedDate: "2026-10-10",
      schoolYear: "2026/2027",
      description:
        "Председател: Любка Павлова · Представител на финансиращия орган: Милена Лъчезарова (гл. експерт в отдел ОКСМД) · Членове: Людмил Пинев, Теодор Велинов, Пламена Христова, Анжелина Георгиева, Методи Цоньовски · Резервен състав: Иво Андров, Кръстина Радева, Тодор Илиев.",
      externalUrl: "https://ilindenche.net/dokumenti/obshtestven-savet",
      archived: false,
      accessibilitySummary: councilSummary,
    },

    // --- Профил на купувача (statutory ЦАИС ЕОП link) ---
    {
      slug: "profil-na-kupuvacha-cais-eop",
      title:
        "Профил на купувача в Централизираната автоматизирана информационна система (ЦАИС ЕОП)",
      category: "profil-na-kupuvacha",
      publishedDate: "2026-01-15",
      schoolYear: "2026",
      description:
        "Съгласно чл. 36а от Закона за обществените поръчки (ЗОП), всички актуални обществени поръчки, обявления и договори на ДГ № 52 „Илинденче“ (ЕИК 000666066) се публикуват в ЦАИС ЕОП.",
      externalUrl: "https://app.eop.bg/",
      archived: false,
    },

    // --- Достъп до информация (ЗДОИ) ---
    {
      slug: "pravila-zdoi-dg-52",
      title:
        "Вътрешни правила и заявление за достъп до обществена информация (ЗДОИ)",
      category: "dostap-do-informatsiya",
      publishedDate: "2026-03-01",
      schoolYear: "2026",
      description:
        "Ред за подаване на заявления за достъп до обществена информация в ДГ № 52 „Илинденче“ и връзка към Платформата за достъп до обществена информация.",
      externalUrl: "https://pitay.government.bg/",
      archived: false,
      accessibilitySummary:
        "Заявления по ЗДОИ могат да се подават писмено в деловодството на Сграда 1 (ул. „Пловдив“ № 25), по електронна поща на info-2206985@edu.mon.bg или електронно чрез Платформата за достъп до обществена информация (pitay.government.bg).",
    },
  ];

  // Cross-check every non-menu /download-{id} in TIER_2_DOWNLOAD_MAP (except broken 151)
  const downloadMapById = new Map<number, string>(TIER_2_DOWNLOAD_MAP);

  const docsDir = path.join(CONTENT_DIR, "documents");
  ensureDir(docsDir);

  for (const doc of documents) {
    if (doc.legacyDownloadId !== undefined) {
      const expectedR2Path = downloadMapById.get(doc.legacyDownloadId);
      if (expectedR2Path !== doc.r2Path) {
        throw new Error(
          `R2 path mismatch for download-${doc.legacyDownloadId}: expected ${expectedR2Path}, got ${doc.r2Path}`
        );
      }
    }

    const record: Record<string, unknown> = {
      title: doc.title,
      category: doc.category,
      publishedDate: doc.publishedDate,
      ...(doc.schoolYear ? { schoolYear: doc.schoolYear } : {}),
      ...(doc.description ? { description: doc.description } : {}),
      ...(doc.r2Path ? { file: `${MEDIA_CDN}${doc.r2Path}` } : {}),
      ...(doc.externalUrl ? { externalUrl: doc.externalUrl } : {}),
      archived: doc.archived,
      ...(doc.accessibilitySummary
        ? { accessibilitySummary: doc.accessibilitySummary }
        : {}),
    };

    writeJsonValidated(
      path.join(docsDir, `${doc.slug}.json`),
      record,
      documentFileSchema
    );

    if (doc.r2Path) {
      const r2Key = doc.r2Path.replace(/^\//, "");
      const sourceUrl =
        doc.legacySourceUrl ??
        (doc.legacyDownloadId !== undefined
          ? `${LIVE_ORIGIN}/download-${doc.legacyDownloadId}/`
          : undefined);
      if (sourceUrl) {
        manifestAssets.push({
          id: `doc-${doc.slug}`,
          kind: "document",
          sourceUrl,
          r2Key,
          cdnUrl: `${MEDIA_CDN}/${r2Key}`,
          contentType: mimeFromUrl(r2Key),
          ...(doc.legacyDownloadId !== undefined
            ? { legacyDownloadId: doc.legacyDownloadId }
            : {}),
          sourcePage: doc.sourcePage,
          contentFile: `content/documents/${doc.slug}.json`,
        });
      }
    }
  }

  // Also add all 9 historical Weekly Menu PDFs from TIER_2_DOWNLOAD_MAP into manifest
  for (const [downloadId, r2Path] of TIER_2_DOWNLOAD_MAP) {
    if (!r2Path.startsWith("/menus/")) continue;
    const r2Key = r2Path.replace(/^\//, "");
    manifestAssets.push({
      id: `menu-download-${downloadId}`,
      kind: "menu",
      sourceUrl: `${LIVE_ORIGIN}/download-${downloadId}/`,
      r2Key,
      cdnUrl: `${MEDIA_CDN}/${r2Key}`,
      contentType: "application/pdf",
      legacyDownloadId: downloadId,
      sourcePage: "/za-roditelite/sedmichno-menyu.html",
      contentFile:
        downloadId === 180 || downloadId === 181
          ? "content/menus/2026-12-07.json"
          : undefined,
    });
  }

  return documents.length;
}

// ---------------------------------------------------------------------------
// 8. Migrate Real Evergreen StaticPages (preserving statutory/schedule pages!)
// ---------------------------------------------------------------------------

async function migrateEvergreenPages(): Promise<number> {
  const [
    koiSmeNieHtml,
    istoriyaHtml,
    misiyaHtml,
    priemHtml,
    dokPostapvaneHtml,
    roditelskiHtml,
  ] = await Promise.all([
    fetchText("/za-nas/koi-sme-nie.html"),
    fetchText("/za-nas/istoriya.html"),
    fetchText("/za-nas/misiya-i-viziya.html"),
    fetchText("/za-roditelite/priem.html"),
    fetchText("/za-roditelite/dokumenti-pri-postapvane.html"),
    fetchText("/za-roditelite/roditelski-sreshti.html"),
  ]);

  // Verify live fetches returned real content (reproducibility check)
  if (
    !koiSmeNieHtml.includes("Илинденче") ||
    !istoriyaHtml.includes("1949") ||
    !misiyaHtml.includes("пирамида") ||
    !priemHtml.includes("Плавна адаптация") ||
    !dokPostapvaneHtml.includes("Здравно-профилактична") ||
    !roditelskiHtml.includes("Мечо Пух")
  ) {
    throw new Error("Unexpected live HTML payload on evergreen pages");
  }

  const pagesDir = path.join(CONTENT_DIR, "pages");

  // 1. koi-sme-nie.mdx
  writeMdxValidated(
    path.join(pagesDir, "koi-sme-nie.mdx"),
    {
      title: "Кои сме ние",
      subtitle:
        "11 групи в две самостоятелни сгради – традиции, съвременна среда и грижа за всяко дете",
      section: "za-nas",
      updatedAt: "2026-12-09",
      seoDescription:
        "Профил на Общинска детска градина № 52 „Илинденче“ – 1 яслена и 10 градински групи в Сграда 1 и Сграда 2, екип и материална база.",
    },
    `Детската градина е първата основна възпитателно-образователна институция в системата на предучилищното образование. Тя съчетава обучение, възпитание и социализация, като полага основите за цялостното развитие на детето. Съгласно Закона за предучилищното и училищното образование (ЗПУО) този етап е от изключително значение за равен старт на всички деца.

В **ДГ № 52 „Илинденче“** са разкрити **11 групи** – **1 яслена група** и **10 градински групи**, разположени в две самостоятелни сгради:

- **Яслена група (1 брой):** обхваща деца от 2- до 3-годишна възраст. Фокусът е върху спокойната адаптация, пълноценното хранене, хигиената и ранното двигателно развитие.
- **Градински групи (10 броя):** обхващат деца от 3- до 7-годишна възраст до постъпването им в първи клас.

### Сграда 1 – пазител на традициите

Построена през **1949 г.** в **ж.к. „Света Троица“, ул. „Пловдив“ № 25**. В нея се отглеждат, възпитават, социализират и обучават деца от 3-годишна възраст до постъпването им в първи клас в **пет градински групи** – **„Звездичка“**, **„Здравец“**, **„Пинокио“**, **„Смехурани“** и **„Цвете“**.

За децата се грижат тринадесет педагози и пет помощник-възпитатели. Учебно-възпитателният процес се осъществява според държавните образователни стандарти по утвърдена програмна система с фокус върху детската активност и творчество, индивидуалния подход и цялостната социална и познавателна подготовка.

### Сграда 2 – символ на иновациите

Открита през **2011 г.** в **ж.к. „Захарна фабрика“, ул. „Кукуш“ № 15**. В нея функционират **яслена група „Мечо Пух“** и **пет градински групи** – **„Бонбончета“**, **„Делфин“**, **„Калинка“**, **„Камбанка“** и **„Слънчице“**.

За яслената група се грижат две медицински сестри и двама помощник-възпитатели, а за градинските групи – десет педагози и пет помощник-възпитатели.

### Материална база и дворове

Занималните в двете сгради са просторни и светли, с обособени кътове за игра, обучение и хранене. Всяка група разполага със самостоятелни сервизни помещения, спалня за следобеден сън и обособена площадка за игри на открито, както и обща спортна площадка. Обширните външни дворове позволяват децата да прекарват пълноценно време на открито и да развиват двигателната си активност през цялата година.

### Специалисти и помощен екип

В образователната дейност и ежедневната грижа в ДГ № 52 „Илинденче“ участват още:

- **Екип за подкрепа за личностно развитие (ЕПЛР):** психолог, логопед и ресурсен учител.
- **Учител по музика:** съвместно с детските учители планира и провежда музикални занимания – пеене, музикални игри, танци и тържества.
- **Медицински екип:** медицински сестри в яслената група и в медицинските кабинети на двете сгради.
- **Административен и стопански екип:** ЗАС, домакин, кухненски екип (главни готвачи и помощник-готвач), поддръжка, шофьор и охрана във всяка сграда.

*Директор: Ваня Платонова*`,
    staticPageFrontmatterSchema
  );

  // 2. istoriya.mdx
  writeMdxValidated(
    path.join(pagesDir, "istoriya.mdx"),
    {
      title: "История",
      subtitle:
        "История и приемственост – от „Здравец“ до ДГ № 52 „Илинденче“",
      section: "za-nas",
      updatedAt: "2026-12-09",
      seoDescription:
        "История на Общинска детска градина № 52 „Илинденче“ в район „Илинден“, София – от 1949 г. до днес.",
    },
    `### История и приемственост – от „Здравец“ до „Илинденче“

Традициите са неразделна част от нашето ежедневие, вплетени в родословното дърво на институцията и в самия ни ценностен код. Те ни дават корен и сигурност, върху които градим бъдещето.

**ДГ № 52 „Илинденче“** (район „Илинден“) е образователна институция с богата история и динамично настояще. Ние развиваме своя потенциал в две уникални образователни пространства:

- **Сграда 1 – пазител на традициите:** построена през **1949 г.** в ж.к. „Света Троица“, ул. „Пловдив“ № 25 (предишно име ОДЗ № 8 „Здравец“). Тя е символ на нашите здрави корени и десетилетен педагогически опит.
- **Сграда 2 – символ на иновациите:** открита през **2011 г.** в ж.к. „Захарна фабрика“, ул. „Кукуш“ № 15. Тя предоставя съвременна, функционална и естетически издържана среда за нашите възпитаници.

### Хората, които изграждат доверието

Историята на всяка институция се гради не само от сградите и програмите, но и от хората, които я ръководят и обичат. Дълги години ДГ № 52 „Илинденче“ е ръководена от **г-жа Соня Богданова** – опитен и отдаден директор, който успява да превърне градината в символ на качество и доверие. Под нейното управление „Илинденче“ укрепва позициите си като една от водещите детски градини в района и града.

Днес продължаваме да пазим тези традиции и да ги надграждаме със съвременни педагогически практики, откритост и партньорство със семействата.

*Директор: Ваня Платонова*`,
    staticPageFrontmatterSchema
  );

  // 3. misiya-i-viziya.mdx
  writeMdxValidated(
    path.join(pagesDir, "misiya-i-viziya.mdx"),
    {
      title: "Мисия и визия",
      subtitle:
        "Съвременна, иновативна и отворена към общността образователна среда",
      section: "za-nas",
      updatedAt: "2026-12-09",
      seoDescription:
        "Мисия, визия и стратегически ценности на ДГ № 52 „Илинденче“ – София. Девиз: „Корени от миналото, крила за бъдещето“.",
    },
    `> Нашият девиз: **„Корени от миналото, крила за бъдещето“**

### Детето на върха на образователната пирамида

Вярваме, че съвършенството е в детайла. Нашата визия следва модела на **„обърнатата пирамида“**, в която всяко дете е в центъра на вниманието. Създаваме пространство, което:

- **Вдъхва увереност:** Подкрепяме детето при изпълнение на неговите игрови, познавателни и практически задачи.
- **Гарантира свобода:** Образователният процес при нас е път към откривателство. Осигуряваме възможност за личен избор на дейности и начини на действие.
- **Уважава индивидуалността:** Всеки процес е съобразен с потребностите, темпото и интересите на децата в групата.

### Екипът – стабилната основа

В основата на образователната пирамида са директорът и екипът от професионалисти – отбор, който целогодишно надгражда компетентностите си. За нас работата в образователната сфера не е просто професия, а призвание и съзнателно избран път.

Екипът ни работи в пълен синхрон, за да осигури стабилна и иновативна среда за развитие. Залагаме на прозрачност, доверие и активно партньорство със семействата, за да може всяко дете да се чувства значимо и подкрепено.

### Отвореност към общността и семейството

Вярваме, че успехът се крие в споделената отговорност. Утвърждаваме се като модерна институция чрез:

- **Партньорство със семейството:** Работим в непрекъснат диалог с Вас в името на най-добрия интерес на детето.
- **Интеграция с общността:** Прозрачност, доверие и активно участие в социалния и културния живот на района и града.

*Директор: Ваня Платонова*`,
    staticPageFrontmatterSchema
  );

  // 4. priem.mdx (clean, removing broken /download-151/, pointing to R2 PDFs + kg.sofia.bg)
  writeMdxValidated(
    path.join(pagesDir, "priem.mdx"),
    {
      title: "Прием",
      subtitle:
        "Кандидатстване през ИСОДЗ (kg.sofia.bg), записване и насоки за плавна адаптация",
      section: "za-roditelite",
      updatedAt: "2026-12-09",
      seoDescription:
        "Информация за прием, записване, необходими документи и плавна адаптация в ДГ № 52 „Илинденче“ чрез ИСОДЗ (kg.sofia.bg).",
    },
    `Приемът на деца в **ДГ № 52 „Илинденче“** (за звено **Ясла** и звено **Детска градина**) се извършва централизирано чрез Информационната система за обслужване на детските заведения на Столична община – [kg.sofia.bg](https://kg.sofia.bg/).

### Полезни документи за изтегляне

- [Модел за работа със семействата и правила за адаптация на децата (PDF)](${MEDIA_CDN}/documents/model-rabota-semeystvata-adaptatsiya.pdf)
- [Необходими документи и изследвания за прием в яслена група (PDF)](${MEDIA_CDN}/documents/neobhodimi-dokumenti-priem-yasla.pdf)
- [Необходими документи и изследвания за прием в първа възрастова група (PDF)](${MEDIA_CDN}/documents/neobhodimi-dokumenti-priem-parva-grupa.pdf)
- [Споразумение за възпитание, социализиране, обучение и отглеждане на дете в ДГ № 52 „Илинденче“ (PDF)](${MEDIA_CDN}/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf)

### Записване на класирани деца (Сграда 1, ул. „Пловдив“ № 25)

Преди записване родителят задължително се запознава с [Правилника за дейността на ДГ № 52 „Илинденче“](${MEDIA_CDN}/documents/pravilnik-za-deynostta-2026-2027.pdf) (срещу подпис) и получава списъка с необходимите медицински изследвания от медицинската сестра.

**Необходими документи при записване:**

1. Заявление по образец, подписано от двамата родители.
2. Оригинали за сверка на удостоверението за раждане на детето и личните карти на родителите.
3. Попълнено [Споразумение за възпитание, социализиране, обучение и отглеждане на дете](${MEDIA_CDN}/documents/sporazumenie-vazpitanie-obuchenie-dg-52.pdf).
4. Документи, посочени в заявлението, удостоверяващи декларираните от родителя/настойника критерии в ИСОДЗ.

> **Важно:** Дете, класирано чрез ИСОДЗ, не се записва, ако се установи, че е заявен критерий, за който не могат да бъдат представени съответните удостоверяващи документи.

**График на записване (Сграда 1):**

- **До 31 май:** 10:00 – 12:00 ч. и 13:00 – 16:00 ч.
- **От 1 юни:** 08:00 – 12:00 ч. и 13:00 – 17:30 ч.

За безопасността на децата молим да заключвате с райбера входната врата в часовете **07:00 – 09:00 ч.** и **15:30 – 19:00 ч.** (през останалото време се използва звънец).

### Плавна адаптация – често задавани въпроси

1. **Какво да правим, ако детето плаче силно при раздяла сутрин?** Препоръчваме сутрешното сбогуване да бъде кратко, топло и решително. Веднага след като поемем детето, екипът ни го успокоява и ангажира с игра. Ако детето остане безутешно за по-дълго време, ще се свържем с Вас веднага.
2. **Може ли детето да носи любима играчка от вкъщи?** В периодите без повишена вирусна заболеваемост разрешаваме една любима „играчка-утешител“ (плюшено мече, кукла или малко одеялце) за следобедния сън. При повишена заболеваемост внасянето на вещи от вкъщи може временно да бъде преустановено от съображения за здравето на децата.
3. **Какво се случва, ако детето отказва да се храни или не може да яде само?** Никога не насилваме децата да ядат. В яслената и първата група учителите и помощник-възпитателите активно помагат и хранят децата, докато изградят самостоятелни навици.
4. **Как се процедира с памперсите и хигиенните навици?** В яслената група (2–3 г.) памперсите се сменят редовно по график, а за децата без памперс подкрепяме изградените навици. Молим да осигурите достатъчно памперси (при нужда) и поне 2–3 комплекта резервни дрехи в шкафчето на детето.
5. **Какъв е сутрешният медицински филтър?** Всяка сутрин медицинско лице или учител извършва индивидуален преглед при приема. Деца с видими симптоми на заболяване (хрема, кашлица, обриви или температура) не се приемат в групата, за да предпазим здравето на всички деца.

### Списък за първия ден

- Удобни пантофи (за предпочитане с лепки и нехлъзгаща подметка), които всеки петък се прибират в раницата и се връщат в понеделник.
- Поне 2–3 комплекта резервни дрехи (бельо, чорапи, тениска, клин/долнище), съобразени със сезона.
- Подробния списък със задължителните медицински документи и сроковете на изследванията ще откриете на страница [Документи при постъпване](/za-roditelite/dokumenti-pri-postapvane).

За въпроси и разяснения ръководството на ДГ № 52 „Илинденче“ е на Ваше разположение на тел. \`+359 2 426 37 77\`, мобилен \`+359 884 801 576\` и електронна поща \`info-2206985@edu.mon.bg\`.`,
    staticPageFrontmatterSchema
  );

  // 5. dokumenti-pri-postapvane.mdx
  writeMdxValidated(
    path.join(pagesDir, "dokumenti-pri-postapvane.mdx"),
    {
      title: "Документи при постъпване",
      subtitle:
        "Задължителни медицински документи, изследвания и срокове за Ясла и Детска градина",
      section: "za-roditelite",
      updatedAt: "2026-12-09",
      seoDescription:
        "Списък на необходимите медицински документи, изследвания и срокове при постъпване в яслена и градинска група в ДГ № 52 „Илинденче“.",
    },
    `Уважаеми родители,

Във връзка с постъпването на Вашето дете в **ДГ № 52 „Илинденче“** Ви представяме пълния списък на медицинските документи и изследвания, които е необходимо да подготвите преди първото посещение (съгласно Наредба № 3/2007 г. и Наредба № 26/2008 г.).

### За приемане в Яслена група (2 – 3 години)

1. **Здравно-профилактична карта** (електронен здравен запис), попълнена от личния лекар.
2. **Данни от прегледи** за липса на хронични заболявания и алергии.
3. **Изследвания на кръв и урина** – извършени до **1 седмица** (до 1 месец по актуални указания) преди постъпването.
4. **Изследване за патогенни чревни бактерии и чревни паразити** – с отрицателен резултат, извършено не по-рано от **15 дни** преди постъпването.
5. **Имунизационен статус** – данни от личния лекар за извършените задължителни имунизации за възрастта съгласно Наредба № 15/2005 г. (или решение от комисия при трайни противопоказания).
6. **Изследване с отрицателна реакция по Васерман** за единия от родителите (извършено в 6-месечен срок преди постъпването в яслата, съгласно Наредба № 26/2008 г.).
7. **Медицинска бележка** от личния лекар за липса на контакт със заразно болен, издадена не по-рано от **3 дни** преди постъпването.

Изтеглете официалния списък: [Необходими документи и изследвания за прием в ясла (PDF)](${MEDIA_CDN}/documents/neobhodimi-dokumenti-priem-yasla.pdf).

### За приемане в Първа и следващи градински групи (3 – 7 години)

1. **Здравно-профилактична карта** (електронен здравен запис) от личния лекар.
2. **Изследване за патогенни чревни бактерии и чревни паразити** – с отрицателен резултат, извършено не по-рано от **15 дни** преди първото посещение.
3. **Имунизационен статус** – данни за поставените задължителни ваксини съгласно Имунизационния календар на Република България.
4. **Медицинска бележка** от личния лекар за липса на контакт със заразно болен (до 3 дни преди постъпването).

Изтеглете официалния списък: [Необходими документи и изследвания за прием в първа възрастова група (PDF)](${MEDIA_CDN}/documents/neobhodimi-dokumenti-priem-parva-grupa.pdf).

### При възобновяване на посещенията след отсъствие

- **При отсъствие за повече от 30 дни** (по епидемични показания) – еднократен отрицателен резултат от изследване за патогенни чревни бактерии.
- **При отсъствие за повече от 2 месеца** – еднократен отрицателен резултат от изследване за чревни паразити (съгласно Наредба № 5/2006 г.).

Молим да спазвате посочените срокове за валидност на изследванията (**15 дни** за чревните проби), за да бъдат документите Ви изрядни при приема.

Благодарим Ви за партньорството и съдействието! Желаем спокоен и успешен старт на децата. Очакваме Ви!`,
    staticPageFrontmatterSchema
  );

  // 6. roditelski-sreshti.mdx
  writeMdxValidated(
    path.join(pagesDir, "roditelski-sreshti.mdx"),
    {
      title: "Родителски срещи",
      subtitle:
        "График на родителските срещи по групи и информация за новоприети семейства",
      section: "za-roditelite",
      updatedAt: "2026-06-03",
      seoDescription:
        "Актуален график и информация за родителските срещи в Сграда 1 и Сграда 2 на ДГ № 52 „Илинденче“ – София.",
    },
    `Уважаеми родители,

Свързваме се предварително с Вас и публикуваме тук актуалните графици за предстоящите родителски срещи в **Сграда 1** и **Сграда 2**. По време на срещите имате възможност да разгледате занималнята, да се запознаете с екипа на групата и да обсъдите организацията на учебната година.

### График на родителските срещи за новоприети групи (юни 2026 г.)

#### Сграда 2 – ул. „Кукуш“ № 15

- **17.06.2026 г. (сряда) от 17:00 ч.** – яслена група **„Мечо Пух“**
- **17.06.2026 г. (сряда) от 18:00 ч.** – група **„Слънчице“**

#### Сграда 1 – ул. „Пловдив“ № 25

- **18.06.2026 г. (четвъртък) от 17:00 ч.** – група **„Смехурани“**
- **19.06.2026 г. (петък) от 17:00 ч.** – група **„Здравец“**

### Какво обсъждаме на родителските срещи

- Запознаване с педагогическия и медицинския екип на групата.
- Дневен режим, плавна адаптация и необходими вещи за първия ден.
- Правилник за дейността, безопасност и канали за ежедневна комуникация между семейството и детската градина.
- Годишен план за празнични инициативи, проекти и допълнителни образователни дейности.

Молим да следите регулярно този раздел и информационните табла в двете сгради за датите на следващите срещи. При въпроси можете да се свържете с нас на тел. \`+359 2 426 37 77\` (Сграда 1) или \`+359 2 426 77 80\` (Сграда 2).

Очакваме Ви!`,
    staticPageFrontmatterSchema
  );

  // 7. obshti-usloviya.mdx (canonical ilindenche.net — no www.ilindenche.net!)
  writeMdxValidated(
    path.join(pagesDir, "obshti-usloviya.mdx"),
    {
      title: "Общи условия",
      subtitle:
        "Условия за ползване на официалния уебсайт на ДГ № 52 „Илинденче“ (ilindenche.net)",
      section: "legal",
      updatedAt: "2026-12-09",
      seoDescription:
        "Общи условия за ползване на официалния уебсайт ilindenche.net на Общинска детска градина № 52 „Илинденче“ – София.",
    },
    `Настоящите Общи условия уреждат ползването на официалния уебсайт **https://ilindenche.net**, поддържан от **Общинска детска градина № 52 „Илинденче“ – град София**.

### I. Данни за институцията

- **Наименование:** Общинска детска градина № 52 „Илинденче“ – град София
- **ЕИК (БУЛСТАТ):** \`000666066\`
- **Седалище и адрес на управление:** гр. София 1309, ж.к. Света Троица, ул. „Пловдив“ № 25 (Сграда 1)
- **Официална електронна поща:** \`info-2206985@edu.mon.bg\`
- **Телефон:** \`+359 2 426 37 77\` (Сграда 1) · \`+359 2 426 77 80\` (Сграда 2)

### II. Предназначение на сайта и съгласие за ползване

Уебсайтът **ilindenche.net** предоставя на родителите, кандидатстващите семейства и гражданите актуална информация за дейността на детската градина, седмичното меню, приема, официалните документи, събитията и начините за контакт. Използването на съдържанието на сайта се счита за израз на съгласие с настоящите Общи условия.

### III. Авторски права и употреба на съдържание

Текстовете, графичните елементи, логото, фотографиите към страници, събития и албуми, както и официалните материали, публикувани на **ilindenche.net**, са защитени от Закона за авторското право и сродните му права.

Всяко възпроизвеждане, публикуване или разпространение на текстове и фотографии (особено на снимки с деца) с търговска или друга цел без изричното писмено съгласие на **ДГ № 52 „Илинденче“** е забранено. Публикуваната информация за контакти на служителите може да се използва единствено по предназначение, а не за маркетингови или рекламни цели.

### IV. Права, задължения и отговорност

**ДГ № 52 „Илинденче“** се ангажира да публикува точна, достоверна и своевременна информация за своята дейност. За Ваше улеснение сайтът съдържа препратки към официални външни портали (като ИСОДЗ \`kg.sofia.bg\`, ЦАИС ЕОП \`app.eop.bg\`, Платформата за ЗДОИ \`pitay.government.bg\`, МИДТ \`midt.gov.bg\` и Google Карти). Детската градина не носи отговорност за съдържанието и политиките за поверителност на външните сайтове.

Потребителите се задължават да използват **ilindenche.net** добросъвестно, без да извършват злоумишлени действия, нарушаващи сигурността или нормалната работа на сайта.

### V. Лични данни и бисквитки

**ДГ № 52 „Илинденче“** не извършва обработване на лични данни на посетителите чрез рекламни, аналитични или проследяващи бисквитки (cookies). Подробна информация за правата Ви съгласно Регламент (ЕС) 2016/679 (GDPR) и ЗЗЛД можете да прочетете в [Политика за лични данни](/politika-za-lichni-danni).

### VI. Промени и контакт при неточности

ДГ № 52 „Илинденче“ си запазва правото да актуализира настоящите Общи условия при промяна в законодателството или услугите. Ако забележите неточност или имате предложение, моля, свържете се с нас на \`info-2206985@edu.mon.bg\` или на тел. \`+359 2 426 37 77\`.`,
    staticPageFrontmatterSchema
  );

  // 8. politika-za-lichni-danni.mdx (with clear placeholder note for КЗЛД-registered independent DPO per #12)
  writeMdxValidated(
    path.join(pagesDir, "politika-za-lichni-danni.mdx"),
    {
      title: "Политика за лични данни",
      subtitle:
        "Информация за обработването на лични данни съгласно Регламент (ЕС) 2016/679 (GDPR) и ЗЗЛД",
      section: "legal",
      updatedAt: "2026-12-09",
      seoDescription:
        "Политика за защита на личните данни на ДГ № 52 „Илинденче“ – София, без проследяващи бисквитки и външни тракери.",
    },
    `**Общинска детска градина № 52 „Илинденче“** осъществява дейността си в съответствие със Закона за защита на личните данни (ЗЗЛД) и Регламент (ЕС) 2016/679 (GDPR).

### 1. Администратор на лични данни

- **Наименование:** Общинска детска градина № 52 „Илинденче“ – град София
- **ЕИК (БУЛСТАТ):** \`000666066\`
- **Седалище и адрес на управление:** гр. София 1309, ж.к. Света Троица, ул. „Пловдив“ № 25
- **Електронна поща:** \`info-2206985@edu.mon.bg\`
- **Телефон:** \`+359 2 426 37 77\`

### 2. Длъжностно лице по защита на данните (ДЛЗД)

> **Бележка за администрацията (преди официално публикуване):** Съгласно чл. 38, пар. 6 от GDPR и указанията на КЗЛД, длъжностното лице по защита на данните трябва да бъде независимо и да не съвместява длъжността директор на институцията. Моля, потвърдете и въведете актуалните данни за контакт на регистрираното в КЗЛД независимо ДЛЗД в **Настройки на сайта** (\`/admin\`).

До актуализирането на вписването въпроси и искания, свързани със защитата на личните данни, можете да отправяте на официалната електронна поща \`info-2206985@edu.mon.bg\` или на тел. \`+359 2 426 37 77\`.

### 3. Бисквитки (Cookies) и външни ресурси

Уебсайтът **https://ilindenche.net** **не използва рекламни, аналитични или проследяващи бисквитки (cookies)** и не зарежда несъгласувани външни проследяващи скриптове или вградени карти при отваряне на страницата. Поради това съгласно **чл. 4а, ал. 4 от Закона за електронната търговия (ЗЕТ)** не е необходимо събиране на съгласие за бисквитки. Интерактивните карти на страница „Контакти“ се зареждат единствено след Ваше изрично натискане.

### 4. Публикуване на снимки на деца

Снимки от живота, празниците и проектите в детската градина се публикуват **само при наличие на писмено информирано съгласие от родителите/настойниците**. Под публикуваните фотографии не се изписват пълните имена на децата, а при качване техническите метаданни (EXIF/GPS) се премахват автоматично. Съгласието може да бъде оттеглено по всяко време.

### 5. Кореспонденция и срокове на съхранение

Уебсайтът не събира данни чрез публични уеб формуляри. При изпращане на запитване по електронна поща или подаване на заявление на място обработваме единствено данните, необходими за разглеждане и отговор на Вашето искане, в сроковете, предвидени в българското законодателство. Не използваме предоставените данни за маркетингови цели.

### 6. Вашите права и надзорен орган

Съгласно Регламент (ЕС) 2016/679 (GDPR) имате право на:

- достъп до личните Ви данни и информация за тяхното обработване;
- коригиране на неточни или непълни данни;
- изтриване („право да бъдете забравени“), включително оттегляне на съгласие за публикуване на снимка;
- ограничаване на обработването и възражение срещу обработването;
- жалба до компетентния надзорен орган.

**Компетентен надзорен орган:**

- **Комисия за защита на личните данни (КЗЛД)**
- **Адрес:** гр. София 1592, бул. „Проф. Цветан Лазаров“ № 2
- **Телефон:** \`+359 2 915 35 18\`
- **Електронна поща:** \`kzld@cpdp.bg\`
- **Уебсайт:** [https://www.cpdp.bg/](https://www.cpdp.bg/)`,
    staticPageFrontmatterSchema
  );

  return 8;
}

// ---------------------------------------------------------------------------
// Main runner
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  console.log("Fetching homepage for event cover mapping...");
  const homeHtml = await fetchText("/");
  const homeCovers: Record<string, string> = {};
  for (const match of homeHtml.matchAll(
    /<a[^>]+href=["'](https:\/\/ilindenche\.net\/sabitiya\/[^"']+\.html)["'][\s\S]{0,600}?<img[^>]+src=["']([^"']+)["']/gi
  )) {
    const pathname = new URL(match[1]).pathname;
    if (!homeCovers[pathname]) {
      homeCovers[pathname] = match[2];
    }
  }

  const manifestAssets: MediaAssetEntry[] = [];

  console.log("1/7 Cropping real building photos from us-bg-1.jpg...");
  await cropBuildingPhotos();

  console.log("2/7 Writing SiteSettings with real live contacts...");
  writeSiteSettings();

  console.log("3/7 Migrating all 13 live events...");
  const eventsCount = await migrateEvents(homeCovers, manifestAssets);

  console.log("4/7 Migrating all 3 projects...");
  const projectsCount = await migrateProjects(manifestAssets);

  console.log("5/7 Migrating all 11 classroom groups...");
  const groupsCount = await migrateGroups();

  console.log("6/7 Migrating gallery album...");
  const albumsCount = await migrateAlbums(manifestAssets);

  console.log("7/7 Migrating all documents & evergreen static pages...");
  const documentsCount = await migrateDocuments(manifestAssets);
  const evergreenPagesCount = await migrateEvergreenPages();

  const manifest: MediaManifest = {
    generatedAt: new Date().toISOString(),
    sourceOrigin: LIVE_ORIGIN,
    mediaCdnUrl: MEDIA_CDN,
    summary: {
      totalAssets: manifestAssets.length,
      legacyDownloads: manifestAssets.filter(
        (a) => a.legacyDownloadId !== undefined
      ).length,
      legacyUploads: manifestAssets.filter((a) =>
        a.sourceUrl.includes("/uploads/") && a.kind === "document"
      ).length,
      googleDrivePdfs: manifestAssets.filter((a) =>
        a.sourceUrl.includes("drive.google.com")
      ).length,
      menuPdfs: manifestAssets.filter((a) => a.kind === "menu").length,
      eventPhotos: manifestAssets.filter((a) => a.kind === "event-photo").length,
      projectPhotos: manifestAssets.filter((a) => a.kind === "project-photo")
        .length,
      albumPhotos: manifestAssets.filter((a) => a.kind === "album-photo").length,
    },
    assets: manifestAssets,
  };

  fs.writeFileSync(
    MANIFEST_PATH,
    `${JSON.stringify(manifest, null, 2)}\n`,
    "utf8"
  );

  console.log("\nMigration complete:");
  console.log(`  Events:          ${eventsCount}`);
  console.log(`  Projects:        ${projectsCount}`);
  console.log(`  Groups:          ${groupsCount}`);
  console.log(`  Albums:          ${albumsCount}`);
  console.log(`  Documents:       ${documentsCount}`);
  console.log(`  Evergreen pages: ${evergreenPagesCount} (5 statutory/schedule pages preserved untouched)`);
  console.log(`  Media manifest:  ${manifest.summary.totalAssets} assets (${manifest.summary.legacyDownloads} legacy /download-* + ${manifest.summary.legacyUploads} /uploads PDFs + ${manifest.summary.googleDrivePdfs} Google Drive PDFs + ${manifest.summary.eventPhotos + manifest.summary.projectPhotos + manifest.summary.albumPhotos} photos)`);
}

main().catch((error: unknown) => {
  console.error("Migration failed:", error);
  process.exit(1);
});
