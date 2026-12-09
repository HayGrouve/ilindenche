"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  BabyIcon,
  BuildingsIcon,
  ChalkboardTeacherIcon,
  FunnelIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AGE_UNIT_LABELS,
  BUILDING_LABELS,
  type AgeUnit,
  type BuildingId,
  type ClassroomGroup,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export interface GroupDirectoryProps {
  groups: ClassroomGroup[];
}

export function GroupDirectory({ groups }: GroupDirectoryProps) {
  const [unitFilter, setUnitFilter] = React.useState<"all" | AgeUnit>("all");
  const [buildingFilter, setBuildingFilter] = React.useState<"all" | BuildingId>(
    "all"
  );

  const nurseryCount = groups.filter((g) => g.ageUnit === "nursery").length;
  const kindergartenCount = groups.filter(
    (g) => g.ageUnit === "kindergarten"
  ).length;
  const building1Count = groups.filter((g) => g.building === "building-1").length;
  const building2Count = groups.filter((g) => g.building === "building-2").length;

  const filteredGroups = React.useMemo(() => {
    return groups.filter((group) => {
      if (unitFilter !== "all" && group.ageUnit !== unitFilter) return false;
      if (buildingFilter !== "all" && group.building !== buildingFilter) {
        return false;
      }
      return true;
    });
  }, [groups, unitFilter, buildingFilter]);

  return (
    <section aria-labelledby="groups-directory-heading" className="space-y-6">
      <div className="flex flex-col gap-4 rounded-[var(--radius-card)] border border-border bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FunnelIcon
              weight="bold"
              className="size-4 text-[var(--brand)]"
              aria-hidden="true"
            />
            <h2
              id="groups-directory-heading"
              className="text-lg font-bold text-foreground sm:text-xl"
            >
              Всички групи в ДГ № 52 „Илинденче“
            </h2>
          </div>
          <p
            aria-live="polite"
            className="text-sm font-medium text-muted-foreground tabular-nums"
          >
            Показани: <strong className="text-foreground">{filteredGroups.length}</strong>{" "}
            от {groups.length} групи
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* AgeUnit filter */}
          <div className="space-y-2">
            <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              Филтър по звено
            </p>
            <div
              role="group"
              aria-label="Филтър по звено"
              className="flex flex-wrap gap-2"
            >
              {(
                [
                  { id: "all", label: `Всички (${groups.length})` },
                  { id: "nursery", label: `Ясла (${nurseryCount})` },
                  {
                    id: "kindergarten",
                    label: `Детска градина (${kindergartenCount})`,
                  },
                ] as const
              ).map((option) => {
                const active = unitFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setUnitFilter(option.id)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
                      active
                        ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                        : "border-border bg-[var(--brand-soft)] text-foreground hover:border-[var(--brand)]/60 hover:bg-secondary"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Building filter */}
          <div className="space-y-2">
            <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              Филтър по сграда
            </p>
            <div
              role="group"
              aria-label="Филтър по сграда"
              className="flex flex-wrap gap-2"
            >
              {(
                [
                  { id: "all", label: "Всички сгради" },
                  { id: "building-1", label: `Сграда 1 (${building1Count})` },
                  { id: "building-2", label: `Сграда 2 (${building2Count})` },
                ] as const
              ).map((option) => {
                const active = buildingFilter === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setBuildingFilter(option.id)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors",
                      active
                        ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                        : "border-border bg-[var(--brand-soft)] text-foreground hover:border-[var(--brand)]/60 hover:bg-secondary"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {filteredGroups.length === 0 ? (
        <div className="card-dvor p-8 text-center">
          <p className="text-base font-semibold text-foreground">
            Няма групи, отговарящи на избраната комбинация от филтри.
          </p>
          <button
            type="button"
            onClick={() => {
              setUnitFilter("all");
              setBuildingFilter("all");
            }}
            className="btn-pill-outline mt-4 text-sm"
          >
            Покажете всички групи
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGroups.map((group) => {
            const isNursery = group.ageUnit === "nursery";
            return (
              <Link
                key={group.slug}
                href={`/ekip/${group.slug}`}
                className="group block h-full rounded-[var(--radius-card)]"
              >
                <Card className="flex h-full flex-col justify-between rounded-[var(--radius-card)] border border-border bg-white ring-0 transition-all group-hover:-translate-y-0.5 group-hover:border-[var(--brand)] group-hover:shadow-md group-hover:shadow-[var(--brand-deep)]/6">
                  <div>
                    <CardHeader className="pb-3">
                      <div className="mb-2 flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={isNursery ? "default" : "secondary"}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-xs font-bold",
                            isNursery
                              ? "bg-[var(--brand-accent)] text-foreground"
                              : "bg-secondary text-[var(--brand)]"
                          )}
                        >
                          {isNursery ? (
                            <BabyIcon weight="bold" className="size-3" aria-hidden="true" />
                          ) : (
                            <ChalkboardTeacherIcon
                              weight="bold"
                              className="size-3"
                              aria-hidden="true"
                            />
                          )}
                          {AGE_UNIT_LABELS[group.ageUnit]}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="rounded-full border-border px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
                        >
                          <BuildingsIcon weight="bold" className="size-3" aria-hidden="true" />
                          {BUILDING_LABELS[group.building]}
                        </Badge>
                      </div>

                      <CardTitle className="text-lg font-bold text-foreground transition-colors group-hover:text-[var(--brand)]">
                        {group.name}
                      </CardTitle>
                      {group.ageGroupLabel ? (
                        <CardDescription className="text-xs font-semibold text-[var(--brand)]">
                          {group.ageGroupLabel}
                        </CardDescription>
                      ) : null}
                    </CardHeader>

                    <CardContent className="space-y-3 pb-4">
                      {group.motto ? (
                        <p className="rounded-[12px] bg-[var(--brand-soft)] px-3 py-2 text-xs leading-relaxed italic text-foreground/85">
                          „{group.motto}“
                        </p>
                      ) : null}

                      {group.description ? (
                        <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                          {group.description}
                        </p>
                      ) : null}

                      {group.teachers.length > 0 ? (
                        <div className="flex items-start gap-2 pt-1 text-xs text-foreground/85">
                          <UsersThreeIcon
                            weight="bold"
                            className="mt-0.5 size-4 shrink-0 text-[var(--brand)]"
                            aria-hidden="true"
                          />
                          <span>
                            {group.teachers
                              .map((t) => `${t.name} (${t.role})`)
                              .join(" · ")}
                          </span>
                        </div>
                      ) : null}
                    </CardContent>
                  </div>

                  <CardFooter className="border-t border-border/70 bg-[var(--brand-soft)]/50 px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--brand)] group-hover:underline">
                      Подробности за групата
                      <ArrowRightIcon
                        weight="bold"
                        className="size-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </CardFooter>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
