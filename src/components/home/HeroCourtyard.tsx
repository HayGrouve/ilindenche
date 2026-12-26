import { SiteImage } from "@/components/shared/SiteImage";
import { LeafIcon, SunIcon } from "@phosphor-icons/react/dist/ssr";

export interface HeroCourtyardPhoto {
  src: string;
  alt: string;
}

/** Linden leaves around the photos. Position, size and colour are static;
    `.hero-leaf` (globals.css) adds the sway under no-preference motion. */
const LEAVES = [
  {
    className: "top-[2%] left-[12%] size-9 text-brand sm:size-11",
    time: "7.5s",
    delay: "0s",
  },
  {
    className: "right-[1%] bottom-[9%] size-8 text-ink-honey sm:size-10",
    time: "9s",
    delay: "-3s",
  },
  {
    className: "bottom-[-4%] left-[30%] size-6 text-brand sm:size-7",
    time: "6.5s",
    delay: "-1.5s",
  },
] as const;

/**
 * The homepage hero picture: both real building photos as two overlapping
 * prints in a sunlit courtyard. A marigold sun turns slowly behind them and
 * three linden leaves sway. The motion is CSS only (transform), so this leaf
 * needs no client JavaScript; it is switched off under reduced motion.
 *
 * Both photos are 628px wide, so each frame stays under ~340 CSS px.
 */
export function HeroCourtyard({
  upper,
  lower,
}: {
  upper: HeroCourtyardPhoto;
  lower: HeroCourtyardPhoto;
}) {
  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-lg lg:mr-0 lg:-ml-8 lg:w-auto">
      <div
        aria-hidden="true"
        className="hero-rise absolute -top-[9%] -right-[7%] w-[46%] text-brand-accent"
      >
        <SunIcon weight="fill" className="hero-sun size-full" />
      </div>

      <div className="hero-rise absolute top-[4%] right-[3%] w-[66%]">
        <div className="relative aspect-[4/3] rotate-2 overflow-hidden rounded-2xl bg-secondary shadow-soft transition-transform duration-300 ease-out hover:rotate-0 hover:scale-[1.015]">
          <SiteImage
            src={upper.src}
            alt={upper.alt}
            fill
            priority
            sizes="(max-width: 560px) 66vw, 340px"
            className="object-cover object-center"
          />
        </div>
      </div>

      <div className="hero-rise absolute bottom-[2%] left-[2%] w-[60%]">
        <div className="relative aspect-[3/2] -rotate-2 overflow-hidden rounded-2xl border-4 border-white bg-secondary shadow-soft transition-transform duration-300 ease-out hover:rotate-0 hover:scale-[1.015]">
          <SiteImage
            src={lower.src}
            alt={lower.alt}
            fill
            priority
            sizes="(max-width: 560px) 60vw, 310px"
            className="object-cover object-[78%_50%]"
          />
        </div>
      </div>

      {LEAVES.map((leaf) => (
        <LeafIcon
          key={leaf.className}
          weight="fill"
          aria-hidden="true"
          className={`hero-leaf absolute ${leaf.className}`}
          style={
            {
              "--sway-time": leaf.time,
              "--sway-delay": leaf.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
