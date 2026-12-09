"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BowlFoodIcon, CaretDownIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { LogoMark } from "./LogoMark";
import { MobileNav } from "./MobileNav";
import {
  ABOUT_DROPDOWN,
  PARENTS_DROPDOWN,
  PRIMARY_DIRECT_LINKS,
  type NavDropdownItem,
} from "./nav-data";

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

  const isGroupActive = dropdown.items.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
  );

  React.useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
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

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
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
        className={cn(
          "inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-[0.9375rem] font-medium whitespace-nowrap text-foreground transition-colors hover:bg-secondary",
          (isOpen || isGroupActive) && "bg-secondary font-semibold text-[var(--brand)]"
        )}
      >
        {dropdown.label}
        <CaretDownIcon
          weight="bold"
          className={cn(
            "size-3.5 transition-transform duration-150",
            isOpen && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div
          id={menuId}
          className="absolute top-full left-0 z-40 mt-2 w-72 rounded-[var(--radius-card)] border border-border bg-white p-2 shadow-lg shadow-[var(--brand-deep)]/10"
        >
          <ul className="flex flex-col gap-0.5">
            {dropdown.items.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex flex-col gap-0.5 rounded-[var(--radius-sm)] px-3 py-2.5 transition-colors hover:bg-[var(--brand-soft)]",
                      active && "bg-secondary"
                    )}
                  >
                    <span
                      className={cn(
                        "text-sm font-semibold text-foreground",
                        active && "text-[var(--brand)]"
                      )}
                    >
                      {item.label}
                    </span>
                    {item.description ? (
                      <span className="text-xs leading-snug text-muted-foreground">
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

export function Header() {
  const pathname = usePathname() ?? "";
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
    <header className="sticky top-0 z-30 border-b border-border/80 bg-[var(--brand-soft)]/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="group inline-flex shrink-0 items-center gap-2.5 rounded-full pr-2"
        >
          <LogoMark size={44} />
          <span className="flex flex-col leading-tight">
            <span className="text-xs font-medium text-muted-foreground">
              ДГ № 52 · София
            </span>
            <span className="text-lg font-bold tracking-tight text-[var(--brand)] group-hover:underline">
              „Илинденче“
            </span>
          </span>
        </Link>

        {/* Desktop 6-item parent-first navigation */}
        <nav aria-label="Основна навигация" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            <NavDropdown
              dropdown={ABOUT_DROPDOWN}
              isOpen={openDropdown === ABOUT_DROPDOWN.id}
              onToggle={() => handleToggle(ABOUT_DROPDOWN.id)}
              onClose={handleClose}
              pathname={pathname}
            />
            <NavDropdown
              dropdown={PARENTS_DROPDOWN}
              isOpen={openDropdown === PARENTS_DROPDOWN.id}
              onToggle={() => handleToggle(PARENTS_DROPDOWN.id)}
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
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-accent)] px-4 py-2 text-[0.9375rem] font-bold whitespace-nowrap text-foreground transition-colors hover:bg-[#eab034]",
                        active && "ring-2 ring-[var(--brand)] ring-offset-2 ring-offset-[var(--brand-soft)]"
                      )}
                    >
                      <BowlFoodIcon
                        weight="bold"
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      />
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
                    className={cn(
                      "inline-flex items-center rounded-full px-3.5 py-2 text-[0.9375rem] font-medium whitespace-nowrap text-foreground transition-colors hover:bg-secondary",
                      active &&
                        "bg-[var(--brand)] font-semibold text-white hover:bg-[#145033]"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <MobileNav />
      </div>
    </header>
  );
}
