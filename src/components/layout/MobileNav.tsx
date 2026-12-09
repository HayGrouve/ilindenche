"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ListIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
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

const ROW_CLASS =
  "flex min-h-12 items-center border-b border-border px-5 py-2.5 leading-snug text-foreground transition-colors hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] focus-visible:outline-offset-[-3px]";
const ROW_ACTIVE_CLASS =
  "font-bold text-[var(--brand)] shadow-[inset_3px_0_0_var(--brand)]";

export function MobileNav() {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname() ?? "";

  const handleClose = () => setOpen(false);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  const directLinks = [
    ...PRIMARY_DIRECT_LINKS.filter((item) => !item.highlight),
    { label: "Галерия", href: "/galeriya" },
  ];

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-11 shrink-0 px-3 min-[380px]:px-3.5 lg:hidden"
          aria-label="Отворете менюто за навигация"
        >
          <ListIcon aria-hidden="true" />
          {/* Icon-only on the narrowest phones so the wordmark keeps its room */}
          <span className="hidden min-[380px]:inline">Меню</span>
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="gap-0 overflow-y-auto bg-white p-0"
      >
        <SheetHeader className="flex h-16 shrink-0 justify-center border-b border-border py-0 pr-16 pl-5 text-left">
          <SheetTitle className="flex items-center gap-3">
            <LogoMark size={36} />
            <span className="type-body leading-tight font-bold text-foreground">
              ДГ № 52 „Илинденче“
            </span>
          </SheetTitle>
          <SheetDescription className="sr-only">
            Основна навигация на сайта на ДГ № 52 „Илинденче“ – София
          </SheetDescription>
        </SheetHeader>

        <nav aria-label="Мобилна навигация" className="flex flex-col pb-10">
          {/* Primary 1-tap parent highlight */}
          <div className="border-b border-border p-5">
            <Link
              href="/sedmichno-menyu"
              onClick={handleClose}
              aria-current={isActive("/sedmichno-menyu") ? "page" : undefined}
              className={cn(
                "flex min-h-12 items-center justify-center rounded-md bg-[var(--brand-accent)] px-4 type-body font-semibold text-foreground transition-colors hover:bg-[var(--brand-accent-hover)]",
                isActive("/sedmichno-menyu") &&
                  "shadow-[inset_0_-3px_0_var(--brand)]"
              )}
            >
              Седмично меню
            </Link>
          </div>

          {/* Direct links */}
          <ul className="flex flex-col">
            {directLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={handleClose}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={cn(
                    ROW_CLASS,
                    "type-lead font-semibold",
                    isActive(item.href) && ROW_ACTIVE_CLASS
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          {[PARENTS_DROPDOWN, ABOUT_DROPDOWN].map((group) => (
            <div key={group.id} className="flex flex-col">
              <p className="px-5 pt-8 pb-2 type-meta font-semibold text-muted-foreground">
                {group.label}
              </p>
              <ul className="flex flex-col border-t border-border">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={handleClose}
                      aria-current={isActive(item.href) ? "page" : undefined}
                      className={cn(
                        ROW_CLASS,
                        "type-body font-medium",
                        isActive(item.href) && ROW_ACTIVE_CLASS
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
