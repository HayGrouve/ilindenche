"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowSquareOutIcon, CaretDownIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { LogoMark } from "./LogoMark";
import { MobileNav } from "./MobileNav";
import {
  ABOUT_DROPDOWN,
  PARENTS_DROPDOWN,
  PRIMARY_DIRECT_LINKS,
  withEDiaryLink,
  type NavDropdownItem,
} from "./nav-data";

/** Top nav item: see `.nav-item` in globals.css. The current section is a
    soft leaf pill behind the label (aria-current / data-current). */
const NAV_ITEM_CLASS = "nav-item";

function NavDropdown({
  dropdown,
  isOpen,
  onToggle,
  onClose,
  pathname,
}: {
  dropdown: NavDropdownItem;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  pathname: string;
}) {
  const containerRef = React.useRef<HTMLLIElement>(null);
  const buttonRef = React.useRef<HTMLButtonElement>(null);
  const menuId = `nav-dropdown-${dropdown.id}`;

  // Long lists (e.g. „За родителите“ with the e-diary) use two columns so
  // the menu fits under the sticky header on short laptop screens.
  const twoColumns = dropdown.items.length > 6;

  const isGroupActive = dropdown.items.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  React.useEffect(() => {
    if (!isOpen) return;

    // Shared by mousedown and focusin. focusin, not blur: it fires only when
    // focus really lands somewhere, so a click on a non-focusable spot or the
    // window losing focus does not close the menu.
    const handleOutside = (event: Event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        buttonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("focusin", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("focusin", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <li ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-controls={isOpen ? menuId : undefined}
        data-current={isGroupActive ? "true" : undefined}
        className={NAV_ITEM_CLASS}
      >
        <span className="nav-label" data-label={dropdown.label}>
          {dropdown.label}
        </span>
        <CaretDownIcon
          className={cn(
            "size-3.5 transition-transform duration-200",
            isOpen && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div
          id={menuId}
          className={cn(
            "nav-menu absolute top-full left-0 z-40 mt-3 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border border-border bg-white p-2 shadow-soft",
            twoColumns ? "w-[38rem]" : "w-80"
          )}
        >
          <ul className={twoColumns ? "grid grid-cols-2 gap-x-1" : "flex flex-col"}>
            {dropdown.items.map((item) => {
              if (item.external) {
                return (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onClose}
                      className="flex flex-col gap-0.5 rounded-md px-3.5 py-2.5 transition-colors hover:bg-secondary"
                    >
                      <span className="inline-flex items-center gap-1.5 type-body leading-snug font-semibold text-foreground">
                        {item.label}
                        <ArrowSquareOutIcon
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="sr-only">
                          {" "}
                          (отваря се в нов прозорец)
                        </span>
                      </span>
                      {item.description ? (
                        <span className="type-meta leading-snug text-muted-foreground">
                          {item.description}
                        </span>
                      ) : null}
                    </a>
                  </li>
                );
              }
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex flex-col gap-0.5 rounded-md px-3.5 py-2.5 transition-colors hover:bg-secondary",
                      active && "bg-mint-strong hover:bg-mint-strong"
                    )}
                  >
                    <span
                      className={cn(
                        "type-body leading-snug font-semibold text-foreground",
                        active && "text-brand"
                      )}
                    >
                      {item.label}
                    </span>
                    {item.description ? (
                      <span className="type-meta leading-snug text-muted-foreground">
                        {item.description}
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

export interface HeaderProps {
  /** Optional e-diary address from site settings (shown under „За родителите“). */
  eDiaryUrl?: string;
}

export function Header({ eDiaryUrl }: HeaderProps = {}) {
  const pathname = usePathname() ?? "";
  const parentsDropdown = React.useMemo<NavDropdownItem>(
    () => ({
      ...PARENTS_DROPDOWN,
      items: withEDiaryLink(PARENTS_DROPDOWN.items, eDiaryUrl),
    }),
    [eDiaryUrl]
  );
  const [openDropdown, setOpenDropdown] = React.useState<string | null>(null);

  React.useEffect(() => {
    setOpenDropdown(null);
  }, [pathname]);

  const handleToggle = (id: string) => {
    setOpenDropdown((prev) => (prev === id ? null : id));
  };

  const handleClose = React.useCallback(() => {
    setOpenDropdown(null);
  }, []);

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <header className="header-surface sticky top-0 z-30 border-b border-border/85 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-5 lg:h-18 lg:gap-6 lg:px-8">
        <Link
          href="/"
          className="group inline-flex min-w-0 items-center gap-3 rounded-pill py-1 pr-2"
        >
          <LogoMark
            size={40}
            className="transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3"
          />
          <span className="min-w-0 type-lead leading-tight font-bold text-foreground transition-colors group-hover:text-brand min-[380px]:whitespace-nowrap">
            ДГ № 52 „Илинденче“
          </span>
        </Link>

        {/* Desktop 6-item parent-first navigation */}
        <nav aria-label="Основна навигация" className="hidden lg:block">
          <ul className="flex items-center gap-1 xl:gap-1.5">
            <NavDropdown
              dropdown={ABOUT_DROPDOWN}
              isOpen={openDropdown === ABOUT_DROPDOWN.id}
              onToggle={() => handleToggle(ABOUT_DROPDOWN.id)}
              onClose={handleClose}
              pathname={pathname}
            />
            <NavDropdown
              dropdown={parentsDropdown}
              isOpen={openDropdown === parentsDropdown.id}
              onToggle={() => handleToggle(parentsDropdown.id)}
              onClose={handleClose}
              pathname={pathname}
            />
            {PRIMARY_DIRECT_LINKS.map((item) => {
              const active = isActive(item.href);

              if (item.highlight) {
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(NAV_ITEM_CLASS, "nav-item-accent mx-1.5")}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              }

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={NAV_ITEM_CLASS}
                  >
                    <span className="nav-label" data-label={item.label}>
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <MobileNav parentsDropdown={parentsDropdown} />
      </div>
    </header>
  );
}
