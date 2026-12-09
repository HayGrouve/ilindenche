"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CaretDownIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { LogoMark } from "./LogoMark";
import { MobileNav } from "./MobileNav";
import {
  ABOUT_DROPDOWN,
  PARENTS_DROPDOWN,
  PRIMARY_DIRECT_LINKS,
  type NavDropdownItem,
} from "./nav-data";

/** Plain text nav item; the current section gets a 2px green underline. */
const NAV_LINK_CLASS =
  "inline-flex h-10 items-center rounded-sm border-y-2 border-transparent type-body font-medium whitespace-nowrap text-foreground transition-colors hover:text-[var(--brand)]";
const NAV_LINK_ACTIVE_CLASS = "border-b-[var(--brand)] text-[var(--brand)]";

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
          NAV_LINK_CLASS,
          "gap-1",
          (isOpen || isGroupActive) && NAV_LINK_ACTIVE_CLASS
        )}
      >
        {dropdown.label}
        <CaretDownIcon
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
          className="absolute top-full left-0 z-40 mt-2 w-80 rounded-md border border-border bg-white p-1.5 shadow-[0_12px_24px_-16px_rgba(15,48,39,0.25)]"
        >
          <ul className="flex flex-col">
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
                      "flex flex-col gap-0.5 rounded-sm px-3 py-2.5 transition-colors hover:bg-[var(--brand-soft)]",
                      active && "bg-[var(--brand-soft)]"
                    )}
                  >
                    <span
                      className={cn(
                        "type-body leading-snug font-semibold text-foreground",
                        active && "text-[var(--brand)]"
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
    <header className="sticky top-0 z-30 border-b border-border bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 lg:h-18 lg:gap-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex min-w-0 items-center gap-3 rounded-sm"
        >
          <LogoMark size={40} />
          <span className="min-w-0 type-lead leading-tight font-bold text-foreground min-[380px]:whitespace-nowrap">
            ДГ № 52 „Илинденче“
          </span>
        </Link>

        {/* Desktop 6-item parent-first navigation */}
        <nav aria-label="Основна навигация" className="hidden lg:block">
          <ul className="flex items-center gap-5 xl:gap-7">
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
                        "inline-flex h-10 items-center rounded-md bg-[var(--brand-accent)] px-3.5 type-body font-semibold whitespace-nowrap text-foreground transition-colors hover:bg-[var(--brand-accent-hover)]",
                        active && "shadow-[inset_0_-3px_0_var(--brand)]"
                      )}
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
                    className={cn(
                      NAV_LINK_CLASS,
                      active && NAV_LINK_ACTIVE_CLASS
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
