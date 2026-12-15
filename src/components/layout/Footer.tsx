import Link from "next/link";
import { ArrowSquareOutIcon } from "@phosphor-icons/react/dist/ssr";
import { getSiteSettings } from "@/lib/content";
import { LogoMark } from "./LogoMark";
import { FOOTER_COLUMNS, withEDiaryLink } from "./nav-data";

const FOOTER_LINK_CLASS =
  "inline-block rounded-md py-2 type-body leading-snug sm:py-0 text-white/95 underline-offset-4 transition-colors hover:text-brand-accent hover:underline focus-visible:outline-brand-accent";

export function Footer() {
  const year = new Date().getFullYear();
  const { eDiaryUrl } = getSiteSettings();
  const columns = FOOTER_COLUMNS.map((column) =>
    column.heading === "За родителите"
      ? { ...column, links: withEDiaryLink(column.links, eDiaryUrl) }
      : column
  );

  return (
    <footer className="border-t-4 border-brand-accent bg-brand-deep text-white">
      <div className="mx-auto max-w-6xl px-5 pt-16 pb-10 lg:px-8 lg:pt-20">
        <div className="mb-12 flex flex-col gap-4 border-b border-white/15 pb-10 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-3 rounded-2xl focus-visible:outline-brand-accent"
          >
            <LogoMark size={44} surface="dark" />
            <span className="flex flex-col leading-tight">
              <span className="type-lead font-bold text-white">
                ДГ № 52 „Илинденче“
              </span>
              <span className="type-meta text-brand-deep-muted">
                Общинска детска градина, район „Илинден“, София
              </span>
            </span>
          </Link>
          <p className="type-body text-brand-deep-muted tabular-nums">
            Работно време: от понеделник до петък, 07:00 - 19:00 ч.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {columns.map((column) => (
            <div key={column.heading} className="flex flex-col gap-3">
              <h2 className="type-body font-bold text-brand-accent">
                {column.heading}
              </h2>
              <ul className="flex flex-col sm:gap-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={FOOTER_LINK_CLASS}
                      >
                        {link.label}
                        <ArrowSquareOutIcon
                          className="ml-1.5 inline size-4 align-[-0.125em]"
                          aria-hidden="true"
                        />
                        <span className="sr-only"> (отваря се в нов прозорец)</span>
                      </a>
                    ) : (
                      <Link href={link.href} className={FOOTER_LINK_CLASS}>
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-white/15 pt-8 type-meta text-brand-deep-muted sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} ДГ № 52 „Илинденче“, София, Столична община. Всички права
            запазени.
          </p>
          <p>Сайтът не използва проследяващи бисквитки.</p>
        </div>
      </div>
    </footer>
  );
}
