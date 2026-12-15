"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowSquareOutIcon, XIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { LogoMark } from "./LogoMark";
import {
  ABOUT_DROPDOWN,
  PARENTS_DROPDOWN,
  PRIMARY_DIRECT_LINKS,
  type NavDropdownItem,
} from "./nav-data";

/** Drawer row. The current page is a soft leaf block with bold green text,
    the same "you are here" language as the desktop nav pill. */
const ROW_CLASS =
  "flex min-h-12 items-center rounded-md px-4 py-2.5 leading-snug text-foreground transition-colors hover:bg-secondary hover:text-brand focus-visible:outline-offset-[-3px]";
const ROW_ACTIVE_CLASS = "bg-mint-strong font-bold text-brand hover:bg-mint-strong";

/** Two staggered lines; the short one draws out to full length on hover. */
function MenuGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="size-5.5"
      aria-hidden="true"
    >
      <path d="M4 8.5h16" />
      <path
        d="M10 15.5h10"
        className="origin-right [transform-box:fill-box] motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover/menu:scale-x-160"
      />
    </svg>
  );
}

/**
 * Pull tab on the open menu's left edge: a hint that the menu can be swiped
 * away to the right. The swipe works anywhere on the menu, and the labelled
 * close button does the same job for keyboards and screen readers.
 */
function DrawerGrip() {
  return (
    <DrawerClose asChild>
      <div
        aria-hidden="true"
        className="absolute top-1/2 right-full grid h-16 w-5 -translate-y-1/2 place-items-center rounded-l-md bg-white"
      >
        <span className="h-8 w-1 rounded-pill bg-input/70" />
      </div>
    </DrawerClose>
  );
}

export interface MobileNavProps {
  /** „За родителите“ with any optional links from site settings. */
  parentsDropdown?: NavDropdownItem;
}

export function MobileNav({
  parentsDropdown = PARENTS_DROPDOWN,
}: MobileNavProps = {}) {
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
    <Drawer
      open={open}
      onOpenChange={setOpen}
      direction="right"
      autoFocus
      // A relaxed thumb swipe should be enough (Vaul's default is 0.25).
      closeThreshold={0.2}
      // Radix already locks the page scroll. Vaul's own iOS workarounds pin
      // the body and can restore the old scroll position after a menu link.
      noBodyStyles
      repositionInputs={false}
    >
      <DrawerTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className={"group/menu text-primary lg:hidden"}
          aria-label="Отворете менюто за навигация"
        >
          <MenuGlyph />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="bg-white">
        <DrawerGrip />
        <DrawerHeader className="flex h-16 shrink-0 justify-center border-b border-border py-0 pr-20 pl-5 text-left">
          <DrawerTitle className="flex items-center gap-3">
            <LogoMark size={36} />
            <span className="type-body leading-tight font-bold text-foreground">
              ДГ&nbsp;№&nbsp;52 „Илинденче“
            </span>
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            Основна навигация на сайта на ДГ № 52 „Илинденче“, София
          </DrawerDescription>
          {/* Same circle, same spot as the menu button it replaces */}
          <DrawerClose asChild>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className={"absolute top-2.5 right-5 text-primary"}
              aria-label="Затворете менюто"
            >
              <XIcon aria-hidden="true" />
            </Button>
          </DrawerClose>
        </DrawerHeader>

        {/* Scrolls up and down by itself; sideways swipes go to the drawer. */}
        <nav
          aria-label="Мобилна навигация"
          className="flex min-h-0 flex-1 touch-pan-y touch-pinch-zoom flex-col overflow-y-auto overscroll-contain pb-10"
        >
          {/* Primary 1-tap parent highlight */}
          <div className="border-b border-border p-5">
            <Link
              href="/sedmichno-menyu"
              onClick={handleClose}
              aria-current={isActive("/sedmichno-menyu") ? "page" : undefined}
              className={cn(
                "flex min-h-12 items-center justify-center rounded-pill bg-brand-accent px-4 type-body font-semibold text-foreground transition-[background-color,transform] hover:bg-brand-accent-hover active:scale-[0.98]",
                isActive("/sedmichno-menyu") &&
                  "font-bold shadow-[0_0_0_2px_#FFFFFF,0_0_0_4px_var(--brand)]"
              )}
            >
              Седмично меню
            </Link>
          </div>

          {/* Direct links */}
          <ul className="flex flex-col gap-0.5 px-3 pt-3">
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

          {[parentsDropdown, ABOUT_DROPDOWN].map((group) => (
            <div key={group.id} className="flex flex-col">
              <p className="mx-5 mt-5 border-t border-border pt-5 pb-1.5 type-meta font-semibold text-muted-foreground">
                {group.label}
              </p>
              <ul className="flex flex-col gap-0.5 px-3">
                {group.items.map((item) => (
                  <li key={item.href}>
                    {item.external ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleClose}
                        className={cn(ROW_CLASS, "gap-2 type-body font-medium")}
                      >
                        {item.label}
                        <ArrowSquareOutIcon
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="sr-only"> (отваря се в нов прозорец)</span>
                      </a>
                    ) : (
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
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </DrawerContent>
    </Drawer>
  );
}
