import Link from "next/link";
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
import type { ClassroomGroup } from "@/lib/types";
import { Reveal } from "./Reveal";

type Tint = "leaf" | "honey" | "apricot" | "sky" | "blossom";

/** Icon disc per tint: pale fill + the matching decorative ink. */
const TINT_DISC: Readonly<Record<Tint, string>> = {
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
const GROUP_SYMBOLS: Readonly<Record<string, { icon: Icon; tint: Tint }>> = {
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

const FALLBACK_SYMBOL = { icon: HeartIcon, tint: "leaf" } as const;

/** „Група „Мечо Пух““ → „Мечо Пух“ (the section heading already says Групи). */
function shortGroupName(name: string): string {
  return name.replace(/^Група\s+/u, "");
}

/**
 * All Групи as name tags that pop in one by one when the section scrolls
 * into view. Each tag links to the group's page under „Екип и групи“.
 */
export function GroupNameTags({
  groups,
  buildingLabels,
}: {
  groups: readonly ClassroomGroup[];
  buildingLabels: Readonly<Record<string, string>>;
}) {
  return (
    <Reveal
      as="ul"
      className="mx-auto flex max-w-4xl flex-wrap justify-center gap-x-3 gap-y-3.5 sm:gap-x-4 sm:gap-y-4"
    >
      {groups.map((group, index) => {
        const symbol = GROUP_SYMBOLS[group.slug] ?? FALLBACK_SYMBOL;
        const SymbolIcon = symbol.icon;
        return (
          <li
            key={group.slug}
            className="reveal-pop"
            style={{ "--reveal-i": index } as React.CSSProperties}
          >
            <Link
              href={`/ekip/${group.slug}`}
              className="group-tag tile-press flex items-center gap-3 rounded-pill border border-border bg-white py-1.5 pr-5 pl-1.5 text-left shadow-soft hover:border-input"
            >
              <span
                aria-hidden="true"
                className={`grid size-11 shrink-0 place-items-center rounded-full ${TINT_DISC[symbol.tint]}`}
              >
                <SymbolIcon weight="fill" className="group-tag-icon size-6" />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="font-bold text-foreground">
                  {shortGroupName(group.name)}
                </span>
                <span className="type-fine text-muted-foreground">
                  {group.ageUnit === "nursery" ? "Ясла, " : ""}
                  {buildingLabels[group.building] ?? ""}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </Reveal>
  );
}
