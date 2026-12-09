import Link from "next/link";
import { LogoMark } from "./LogoMark";
import { FOOTER_COLUMNS } from "./nav-data";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 rounded-t-[28px] bg-[var(--brand-deep)] text-white">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-8 sm:px-6">
        <div className="mb-10 flex flex-col gap-3 border-b border-white/15 pb-8 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-3 rounded-full focus-visible:outline-[var(--brand-accent)]"
          >
            <LogoMark size={42} />
            <span className="flex flex-col leading-tight">
              <span className="text-base font-bold text-white">
                ДГ № 52 „Илинденче“
              </span>
              <span className="text-xs text-[#C4DCCD]">
                Общинска детска градина · район „Илинден“, София
              </span>
            </span>
          </Link>
          <p className="text-sm text-[#C4DCCD] tabular-nums">
            Работно време: понеделник – петък, 07:00 – 19:00 ч.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {FOOTER_COLUMNS.map((column) => (
            <div key={column.heading} className="flex flex-col gap-3">
              <h2 className="text-sm font-bold tracking-wide text-[var(--brand-accent)]">
                {column.heading}
              </h2>
              <ul className="flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-block rounded-xs text-sm leading-snug text-white/95 underline-offset-4 transition-colors hover:text-[var(--brand-accent)] hover:underline focus-visible:outline-[var(--brand-accent)]"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/15 pt-6 text-xs text-[#C4DCCD] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} ДГ № 52 „Илинденче“ – София, Столична община. Всички права
            запазени.
          </p>
          <p>Сайтът не използва проследяващи бисквитки.</p>
        </div>
      </div>
    </footer>
  );
}
