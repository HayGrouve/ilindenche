import type { Icon } from "@phosphor-icons/react";
import {
  BellSimpleIcon,
  BugBeetleIcon,
  CookieIcon,
  FeatherIcon,
  FlowerIcon,
  HeartIcon,
  PawPrintIcon,
  PlantIcon,
  SmileyIcon,
  StarIcon,
  SunIcon,
  WavesIcon,
} from "@phosphor-icons/react/dist/ssr";

export type GroupTint = "leaf" | "honey" | "apricot" | "sky" | "blossom";

/** Icon disc per tint: pale fill + the matching decorative ink. */
export const TINT_DISC: Readonly<Record<GroupTint, string>> = {
  leaf: "bg-mint-strong text-brand",
  honey: "bg-tint-honey text-ink-honey",
  apricot: "bg-tint-apricot text-ink-apricot",
  sky: "bg-tint-sky text-ink-sky",
  blossom: "bg-tint-blossom text-ink-blossom",
};

/**
 * The symbol of each Група, the way a cubby in the cloakroom carries the
 * group's picture. Keyed by content slug; a Група added later in the CMS
 * falls back to the heart until it gets its own symbol here.
 */
const GROUP_SYMBOLS: Readonly<Record<string, { icon: Icon; tint: GroupTint }>> =
  {
    "grupa-mecho-puh": { icon: PawPrintIcon, tint: "honey" },
    "grupa-zvezdichka": { icon: StarIcon, tint: "sky" },
    "grupa-zdravec": { icon: PlantIcon, tint: "leaf" },
    "grupa-pinokio": { icon: FeatherIcon, tint: "apricot" },
    "grupa-smehurani": { icon: SmileyIcon, tint: "honey" },
    "grupa-cvete": { icon: FlowerIcon, tint: "blossom" },
    "grupa-bonboncheta": { icon: CookieIcon, tint: "apricot" },
    "grupa-delfin": { icon: WavesIcon, tint: "sky" },
    "grupa-kalinka": { icon: BugBeetleIcon, tint: "blossom" },
    "grupa-kambanka": { icon: BellSimpleIcon, tint: "leaf" },
    "grupa-slanchice": { icon: SunIcon, tint: "honey" },
  };

const FALLBACK_SYMBOL: { icon: Icon; tint: GroupTint } = {
  icon: HeartIcon,
  tint: "leaf",
};

export function getGroupSymbol(slug: string): { icon: Icon; tint: GroupTint } {
  return GROUP_SYMBOLS[slug] ?? FALLBACK_SYMBOL;
}

/** „Група „Мечо Пух““ -> „Мечо Пух“ (when context already indicates Група). */
export function shortGroupName(name: string): string {
  return name.replace(/^Група\s+/u, "");
}
