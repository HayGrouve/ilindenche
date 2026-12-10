import Link from "next/link";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items: readonly BreadcrumbItem[] }) {
  return (
    <nav aria-label="Навигационна пътека" className="mb-5">
      <ol className="flex flex-wrap items-center gap-x-2 type-meta text-muted-foreground">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li
              key={`${item.label}-${index}`}
              className="inline-flex min-w-0 items-center gap-x-2"
            >
              {index > 0 ? (
                <CaretRightIcon
                  className="size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              ) : null}
              {!isLast && item.href ? (
                <Link
                  href={item.href}
                  className="-my-2 -mx-2 inline-flex min-h-11 items-center rounded-pill px-2 font-medium text-brand underline-offset-4 transition-colors hover:bg-white/75 hover:text-brand-deep hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={
                    isLast
                      ? "min-w-0 py-0.5 font-semibold text-foreground"
                      : "py-0.5"
                  }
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
