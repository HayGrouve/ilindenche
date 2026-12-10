import Link from "next/link";
import { MapPinIcon } from "@phosphor-icons/react/dist/ssr";
import { Reveal } from "@/components/home/Reveal";
import { TINT_DISC, getGroupSymbol } from "@/components/shared/group-symbols";
import {
  AGE_UNIT_LABELS,
  BUILDING_LABELS,
  BUILDINGS,
  type BuildingId,
  type ClassroomGroup,
} from "@/lib/types";

export interface GroupDirectoryProps {
  groups: ClassroomGroup[];
  /** Optional one-line address per building, shown under its heading. */
  buildingAddresses?: Partial<Record<BuildingId, string>>;
}

/**
 * All groups, one block per building. Each Група is a courtyard card with
 * its cloakroom symbol (the same as on the homepage name tags), its name
 * (the card's one link), its Звено and the staff. The cards rise in one by
 * one as the block scrolls into view.
 */
export function GroupDirectory({
  groups,
  buildingAddresses,
}: GroupDirectoryProps) {
  return (
    <section aria-labelledby="groups-directory-heading">
      <h2 id="groups-directory-heading" className="section-heading">
        Всички групи в ДГ № 52 „Илинденче“
      </h2>

      <div className="mt-8 space-y-14 lg:mt-10 lg:space-y-16">
        {BUILDINGS.map((buildingId) => {
          const buildingGroups = groups.filter(
            (group) => group.building === buildingId
          );
          if (buildingGroups.length === 0) {
            return null;
          }
          const address = buildingAddresses?.[buildingId];

          return (
            <section
              key={buildingId}
              aria-labelledby={`groups-${buildingId}-heading`}
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <span
                  aria-hidden="true"
                  className="grid size-12 shrink-0 place-items-center rounded-full bg-tint-honey text-ink-honey"
                >
                  <MapPinIcon className="size-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3
                    id={`groups-${buildingId}-heading`}
                    className="type-h3 font-bold text-foreground"
                  >
                    {BUILDING_LABELS[buildingId]}
                  </h3>
                  {address ? (
                    <p className="type-meta text-muted-foreground">{address}</p>
                  ) : null}
                </div>
                <p className="rounded-pill bg-tint-honey px-3.5 py-1 type-meta font-semibold text-foreground tabular-nums">
                  {buildingGroups.length}{" "}
                  {buildingGroups.length === 1 ? "група" : "групи"}
                </p>
              </div>

              <Reveal
                as="ul"
                className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6"
              >
                {buildingGroups.map((group, index) => (
                  <li
                    key={group.slug}
                    className="reveal-item flex"
                    style={{ "--reveal-i": index } as React.CSSProperties}
                  >
                    <GroupCard group={group} />
                  </li>
                ))}
              </Reveal>
            </section>
          );
        })}
      </div>
    </section>
  );
}

function GroupCard({ group }: { group: ClassroomGroup }) {
  const symbol = getGroupSymbol(group.slug);
  const SymbolIcon = symbol.icon;
  const unitLabel = AGE_UNIT_LABELS[group.ageUnit];

  return (
    <article className="card-dvor tile-press group-tag relative flex w-full flex-col p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span
          aria-hidden="true"
          className={`grid size-12 shrink-0 place-items-center rounded-full ${TINT_DISC[symbol.tint]}`}
        >
          <SymbolIcon weight="fill" className="group-tag-icon size-6" />
        </span>
        <span className="rounded-pill border border-border bg-brand-soft px-3 py-0.5 type-meta font-semibold text-foreground">
          {unitLabel}
        </span>
      </div>

      <h4 className="mt-4 type-h3 font-bold text-foreground">
        <Link href={`/ekip/${group.slug}`} className="link-cover">
          {group.name}
        </Link>
      </h4>
      {group.ageGroupLabel && group.ageGroupLabel !== unitLabel ? (
        <p className="type-meta text-muted-foreground">{group.ageGroupLabel}</p>
      ) : null}

      {group.teachers.length > 0 ? (
        <ul className="mt-4 space-y-2.5 border-t border-border pt-4">
          {group.teachers.map((member, idx) => (
            <li key={`${member.name}-${idx}`} className="leading-snug">
              <span className="block font-semibold text-foreground">
                {member.name}
              </span>
              <span className="block type-meta text-muted-foreground">
                {member.role}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 border-t border-border pt-4 type-meta text-muted-foreground">
          Екипът на групата се обявява в началото на учебната година.
        </p>
      )}
    </article>
  );
}
