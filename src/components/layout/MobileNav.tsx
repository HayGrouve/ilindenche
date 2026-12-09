"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BowlFoodIcon, ListIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { LogoMark } from "./LogoMark";
import {
  ABOUT_DROPDOWN,
  PARENTS_DROPDOWN,
  PRIMARY_DIRECT_LINKS,
} from "./nav-data";

export function MobileNav() {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname() ?? "";

  const handleClose = () => setOpen(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          className="h-10 rounded-full bg-[var(--brand)] px-4 text-sm font-semibold text-white hover:bg-[#145033] lg:hidden"
          aria-label="Отворете менюто за навигация"
        >
          <ListIcon weight="bold" data-icon="inline-start" aria-hidden="true" />
          Меню
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-[88vw] max-w-sm overflow-y-auto bg-[var(--brand-soft)] p-0"
      >
        <SheetHeader className="border-b border-border bg-white px-5 py-4 text-left">
          <SheetTitle className="flex items-center gap-3">
            <LogoMark size={36} />
            <span className="flex flex-col leading-tight">
              <span className="text-xs font-medium text-muted-foreground">
                ДГ № 52
              </span>
              <span className="text-base font-bold text-[var(--brand)]">
                „Илинденче“
              </span>
            </span>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Основна навигация на сайта на ДГ № 52 „Илинденче“ – София
          </SheetDescription>
        </SheetHeader>

        <nav aria-label="Мобилна навигация" className="flex flex-col gap-5 p-5">
          {/* Primary 1-tap parent highlight */}
          <Link
            href="/sedmichno-menyu"
            onClick={handleClose}
            aria-current={isActive("/sedmichno-menyu") ? "page" : undefined}
            className={cn(
              "flex items-center justify-center gap-2 rounded-full bg-[var(--brand-accent)] px-4 py-3 text-sm font-bold text-foreground shadow-xs transition-opacity hover:opacity-95",
              isActive("/sedmichno-menyu") && "ring-2 ring-[var(--brand)]"
            )}
          >
            <BowlFoodIcon weight="bold" className="size-4" aria-hidden="true" />
            Седмично меню
          </Link>

          {/* Direct links */}
          <ul className="flex flex-col gap-1">
            {PRIMARY_DIRECT_LINKS.filter((item) => !item.highlight).map(
              (item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={handleClose}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={cn(
                      "block rounded-[var(--radius-sm)] px-3 py-2.5 text-base font-semibold text-foreground transition-colors hover:bg-secondary",
                      isActive(item.href) &&
                        "bg-[var(--brand)] text-white hover:bg-[var(--brand)]"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            )}
            <li>
              <Link
                href="/galeriya"
                onClick={handleClose}
                aria-current={isActive("/galeriya") ? "page" : undefined}
                className={cn(
                  "block rounded-[var(--radius-sm)] px-3 py-2.5 text-base font-semibold text-foreground transition-colors hover:bg-secondary",
                  isActive("/galeriya") &&
                    "bg-[var(--brand)] text-white hover:bg-[var(--brand)]"
                )}
              >
                Галерия
              </Link>
            </li>
          </ul>

          <Separator />

          {/* За родителите group */}
          <div className="flex flex-col gap-1.5">
            <p className="px-3 text-xs font-bold tracking-wide text-muted-foreground uppercase">
              {PARENTS_DROPDOWN.label}
            </p>
            <ul className="flex flex-col gap-0.5">
              {PARENTS_DROPDOWN.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={handleClose}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={cn(
                      "block rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary",
                      isActive(item.href) &&
                        "bg-[var(--brand)] font-semibold text-white hover:bg-[var(--brand)]"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <Separator />

          {/* За нас group */}
          <div className="flex flex-col gap-1.5">
            <p className="px-3 text-xs font-bold tracking-wide text-muted-foreground uppercase">
              {ABOUT_DROPDOWN.label}
            </p>
            <ul className="flex flex-col gap-0.5">
              {ABOUT_DROPDOWN.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={handleClose}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={cn(
                      "block rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-secondary",
                      isActive(item.href) &&
                        "bg-[var(--brand)] font-semibold text-white hover:bg-[var(--brand)]"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
