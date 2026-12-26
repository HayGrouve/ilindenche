/**
 * Shared domain enums and labels (aligned with GLOSSARY.md), re-exported by
 * `./types` next to the schemas that use them.
 * No zod, no Node APIs: safe to import from client components.
 */

/**
 * The 14 allergens of Regulation (EU) 1169/2011, Annex II, plus honey, which
 * is not on the EU list but which the kitchen marks in its Word menu.
 */
export const ALLERGEN_KEYS = [
  "gluten",
  "dairy",
  "egg",
  "fish",
  "honey",
  "nuts",
  "peanuts",
  "soy",
  "sesame",
  "celery",
  "mustard",
  "crustaceans",
  "molluscs",
  "lupin",
  "sulphites",
] as const;

export type AllergenKey = (typeof ALLERGEN_KEYS)[number];

export const ALLERGEN_LABELS: Readonly<Record<AllergenKey, string>> = {
  gluten: "глутен",
  dairy: "млечни",
  egg: "яйце",
  fish: "риба",
  honey: "мед",
  nuts: "ядки",
  peanuts: "фъстъци",
  soy: "соя",
  sesame: "сусам",
  celery: "целина",
  mustard: "синап",
  crustaceans: "ракообразни",
  molluscs: "мекотели",
  lupin: "лупина",
  sulphites: "сулфити",
};

export const AGE_UNITS = ["kindergarten", "nursery"] as const;
export type AgeUnit = (typeof AGE_UNITS)[number];

export const AGE_UNIT_LABELS: Readonly<Record<AgeUnit, string>> = {
  kindergarten: "Детска градина",
  nursery: "Ясла",
};

export const BUILDINGS = ["building-1", "building-2"] as const;
export type BuildingId = (typeof BUILDINGS)[number];

export const BUILDING_LABELS: Readonly<Record<BuildingId, string>> = {
  "building-1": "Сграда 1",
  "building-2": "Сграда 2",
};

/** A Сграда choice that can also mean both buildings (closures, specialists). */
export const BUILDING_CHOICES = ["both", ...BUILDINGS] as const;
export type BuildingChoice = (typeof BUILDING_CHOICES)[number];

export const DOCUMENT_CATEGORIES = [
  "administrativni",
  "blanki",
  "byudzhet-i-otcheti",
  "obshtestven-savet",
  "dopalnitelni-obrazovatelni-deynosti",
  "dokumenti-pri-postapvane",
  "profil-na-kupuvacha",
  "dostap-do-informatsiya",
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_CATEGORY_LABELS: Readonly<
  Record<DocumentCategory, string>
> = {
  administrativni: "Административни",
  blanki: "Бланки",
  "byudzhet-i-otcheti": "Бюджет и отчети",
  "obshtestven-savet": "Обществен съвет",
  "dopalnitelni-obrazovatelni-deynosti": "Допълнителни образователни дейности",
  "dokumenti-pri-postapvane": "Документи при постъпване",
  "profil-na-kupuvacha": "Профил на купувача",
  "dostap-do-informatsiya": "Достъп до информация (ЗДОИ)",
};

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri"] as const;
export type DayKey = (typeof DAY_KEYS)[number];

export const PROJECT_STATUSES = ["active", "archived"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const ANNOUNCEMENT_KINDS = ["urgent", "info"] as const;
export type AnnouncementKind = (typeof ANNOUNCEMENT_KINDS)[number];
