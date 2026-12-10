import Link from "next/link";
import {
  TINT_DISC,
  getGroupSymbol,
  shortGroupName,
} from "@/components/shared/group-symbols";
import type { ClassroomGroup } from "@/lib/types";
import { Reveal } from "./Reveal";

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
        const symbol = getGroupSymbol(group.slug);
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
