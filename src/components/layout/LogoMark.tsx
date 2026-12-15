import { cn } from "@/lib/utils";

export interface LogoMarkProps {
  /** Pixel size of the square emblem. Defaults to 44. */
  size?: number;
  /**
   * The surface the emblem sits on. On "dark" (the forest footer) the big
   * leaf turns cream with green numerals, because the brand green all but
   * disappears there. Defaults to "light".
   */
  surface?: "light" | "dark";
  /** Set to false when rendered standalone without adjacent brand text. */
  decorative?: boolean;
  className?: string;
}

/* "Big and little": a linden-green leaf carrying the number, with a small
   marigold leaf tucked in beside it. Four plain paths on a 48 grid, numerals
   outlined from Nunito Black, so the emblem needs no font, mask or id. The
   same paths are in src/app/icon.svg and public/favicon.ico: change all three
   together. */
const LITTLE_LEAF =
  "M7.96,3.85c3.2,-0.58 5.99,-0.88 8.37,-0.9c0.3,0 0.46,0.15 0.46,0.46c-0.02,1.71 -0.18,3.62 -0.48,5.75c-3.74,2.11 -6.73,5.38 -8.48,9.33c-3.65,-0.36 -6.51,-3.39 -6.61,-7.11c-0.11,-3.9 2.85,-7.21 6.75,-7.53z";
const BIG_LEAF =
  "M24.59,8.15c8.05,-1.45 15.07,-2.2 21.05,-2.26c0.76,0 1.14,0.38 1.14,1.14c-0.06,5.98 -0.81,13 -2.26,21.05c-0.8,9.78 -9.11,17.23 -18.92,16.96c-9.81,-0.27 -17.7,-8.16 -17.97,-17.97c-0.27,-9.81 7.18,-18.12 16.96,-18.92z";
const BIG_LEAF_SHADE =
  "M46.5,6.18c0.19,0.19 0.29,0.48 0.29,0.86c-0.06,5.98 -0.81,13 -2.26,21.05c-0.8,9.78 -9.11,17.23 -18.92,16.96c-4.91,-0.13 -9.33,-2.17 -12.56,-5.41z";
const NUMERALS =
  "M20.02,33.79c-0.62,0 -1.27,-0.07 -1.96,-0.21c-0.68,-0.14 -1.32,-0.36 -1.9,-0.66c-0.35,-0.18 -0.59,-0.42 -0.73,-0.71c-0.14,-0.29 -0.18,-0.58 -0.14,-0.88c0.05,-0.3 0.16,-0.56 0.35,-0.79c0.19,-0.23 0.43,-0.38 0.72,-0.45c0.29,-0.07 0.61,-0.02 0.96,0.16c0.43,0.21 0.87,0.36 1.33,0.46c0.46,0.1 0.89,0.15 1.29,0.15c0.44,0 0.81,-0.06 1.12,-0.19c0.31,-0.13 0.55,-0.32 0.71,-0.56c0.16,-0.25 0.24,-0.54 0.24,-0.87c0,-0.52 -0.17,-0.92 -0.52,-1.22c-0.35,-0.3 -0.81,-0.44 -1.4,-0.44c-0.26,0 -0.54,0.04 -0.84,0.12c-0.3,0.08 -0.62,0.23 -0.94,0.45c-0.14,0.08 -0.34,0.16 -0.58,0.26c-0.24,0.1 -0.5,0.15 -0.75,0.15c-0.46,0 -0.81,-0.11 -1.03,-0.33c-0.22,-0.22 -0.33,-0.53 -0.33,-0.93v-5.85c0,-0.49 0.13,-0.86 0.4,-1.12c0.26,-0.26 0.64,-0.39 1.11,-0.39h6.08c0.48,0 0.85,0.12 1.1,0.37c0.26,0.24 0.39,0.61 0.39,1.08c0,0.46 -0.13,0.82 -0.39,1.07c-0.26,0.24 -0.63,0.37 -1.1,0.37h-4.24v3.04h-0.81c0.31,-0.36 0.72,-0.64 1.22,-0.82c0.5,-0.19 1.05,-0.28 1.65,-0.28c0.86,0 1.63,0.18 2.29,0.55c0.66,0.37 1.17,0.88 1.54,1.54c0.37,0.66 0.55,1.43 0.55,2.3c0,0.93 -0.22,1.75 -0.65,2.45c-0.43,0.7 -1.05,1.25 -1.86,1.63c-0.81,0.38 -1.77,0.57 -2.88,0.57zM28.71,33.58c-0.57,0 -0.98,-0.13 -1.23,-0.4c-0.25,-0.26 -0.38,-0.66 -0.38,-1.17c0,-0.36 0.08,-0.69 0.24,-0.97c0.16,-0.28 0.37,-0.56 0.63,-0.83l3.39,-3.54c0.5,-0.54 0.86,-1.01 1.07,-1.39c0.21,-0.39 0.32,-0.78 0.32,-1.16c0,-0.49 -0.16,-0.86 -0.48,-1.1c-0.32,-0.24 -0.79,-0.37 -1.39,-0.37c-0.31,0 -0.64,0.04 -0.99,0.13c-0.35,0.08 -0.72,0.23 -1.12,0.44c-0.35,0.15 -0.66,0.2 -0.94,0.14c-0.28,-0.06 -0.51,-0.21 -0.7,-0.43c-0.19,-0.22 -0.3,-0.47 -0.35,-0.76c-0.05,-0.28 0,-0.56 0.13,-0.84c0.13,-0.28 0.36,-0.51 0.7,-0.69c0.59,-0.32 1.21,-0.56 1.85,-0.7c0.64,-0.14 1.28,-0.21 1.93,-0.21c1.06,0 1.95,0.15 2.66,0.46c0.72,0.31 1.26,0.76 1.64,1.35c0.37,0.59 0.56,1.31 0.56,2.18c0,0.54 -0.08,1.07 -0.24,1.59c-0.16,0.52 -0.42,1.03 -0.77,1.55c-0.35,0.52 -0.83,1.06 -1.42,1.65l-3.14,3.1v-0.89h4.78c0.48,0 0.84,0.12 1.09,0.37c0.25,0.24 0.38,0.6 0.38,1.06c0,0.46 -0.13,0.82 -0.38,1.08c-0.25,0.25 -0.62,0.38 -1.09,0.38z";

/** The emblem of ДГ № 52 „Илинденче“. */
export function LogoMark({
  size = 44,
  surface = "light",
  decorative = true,
  className,
}: LogoMarkProps) {
  const onDark = surface === "dark";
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
        <path d={LITTLE_LEAF} fill="var(--brand-accent)" />
        <path d={BIG_LEAF} fill={onDark ? "var(--brand-soft)" : "var(--brand)"} />
        <path
          d={BIG_LEAF_SHADE}
          fill={onDark ? "var(--brand)" : "#000000"}
          fillOpacity={onDark ? 0.08 : 0.12}
        />
        <path d={NUMERALS} fill={onDark ? "var(--brand)" : "#FFFFFF"} />
      </svg>
    </span>
  );
}
