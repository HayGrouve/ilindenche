import Link from "next/link";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: readonly BreadcrumbItem[] }) {
  return (
    <nav aria-label="Навигационна пътека" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li
              key={`${item.label}-${index}`}
              className="inline-flex items-center gap-1.5"
            >
              {index > 0 ? (
                <CaretRightIcon
                  weight="bold"
                  className="size-3.5 shrink-0 text-muted-foreground/70"
                  aria-hidden="true"
                />
              ) : null}
              {!isLast && item.href ? (
                <Link
                  href={item.href}
                  className="font-medium text-[var(--brand)] underline-offset-4 hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={isLast ? "font-medium text-foreground" : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
