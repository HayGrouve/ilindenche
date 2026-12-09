import { cn } from "@/lib/utils";

export interface LogoMarkProps {
  /** Pixel size of the square emblem. Defaults to 44. */
  size?: number;
  /** Set to false when rendered standalone without adjacent brand text. */
  decorative?: boolean;
  className?: string;
}

/**
 * Single swappable logo component for ДГ № 52 „Илинденче“.
 * Replace this component's SVG markup with the final kindergarten emblem
 * (SVG or <Image />) without touching Header, Footer, or print sheets.
 */
export function LogoMark({
  size = 44,
  decorative = true,
  className,
}: LogoMarkProps) {
  return (
    <span
      data-slot="logo-mark"
      className={cn("inline-grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        role={decorative ? undefined : "img"}
        aria-hidden={decorative ? true : undefined}
        aria-label={decorative ? undefined : "Емблема на ДГ № 52 „Илинденче“"}
      >
        <circle
          cx="24"
          cy="24"
          r="22"
          fill="var(--brand)"
          stroke="var(--brand-accent)"
          strokeWidth="2.5"
        />
        <path
          d="M24 7.5c2.2 2.1 2.9 4.5 1.8 6.4-2.1-.1-3.9-1.5-4.3-3.7 1.1-.9 1.9-1.8 2.5-2.7Z"
          fill="var(--brand-accent)"
        />
        <text
          x="24"
          y="31.5"
          textAnchor="middle"
          fontWeight="700"
          fontSize="18"
          letterSpacing="-0.03em"
          fill="#FFFFFF"
        >
          52
        </text>
      </svg>
    </span>
  );
}
