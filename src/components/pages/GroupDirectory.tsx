import Link from "next/link";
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
 * All groups as a plain list, one column per building. Each row: the group
 * name (link to its page), its unit, and the staff as plain text.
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

      <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-14 md:grid-cols-2 lg:mt-10">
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
              <div className="border-b-2 border-foreground pb-4">
                <h3
                  id={`groups-${buildingId}-heading`}
                  className="type-h3 font-bold text-foreground"
                >
                  {BUILDING_LABELS[buildingId]}
                </h3>
                <p className="type-meta text-muted-foreground tabular-nums">
                  {buildingGroups.length}{" "}
                  {buildingGroups.length === 1 ? "група" : "групи"}
                  {address ? `, ${address}` : ""}
                </p>
              </div>

              <ul className="divide-y divide-border">
                {buildingGroups.map((group) => (
                  <li key={group.slug} className="py-6">
                    <h4 className="type-lead font-bold text-foreground">
                      <Link
                        href={`/ekip/${group.slug}`}
                        className="rounded-sm text-primary underline decoration-[1.5px] underline-offset-4 transition-colors hover:text-brand-deep"
                      >
                        {group.name}
                      </Link>
                    </h4>
                    <p className="mt-1 type-meta text-muted-foreground">
                      {group.ageGroupLabel ?? AGE_UNIT_LABELS[group.ageUnit]}
                    </p>
                    {group.teachers.length > 0 ? (
                      <ul className="mt-3 space-y-1">
                        {group.teachers.map((member, idx) => (
                          <li
                            key={`${member.name}-${idx}`}
                            className="grid grid-cols-2 gap-x-4"
                          >
                            <span>{member.name}</span>
                            <span>{member.role}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </section>
  );
}
