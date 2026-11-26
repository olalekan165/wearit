import { Asterisk } from "lucide-react";

import { FREE_DELIVERY_THRESHOLD } from "@/content/site";
import { formatPrice } from "@/lib/utils";

const notes = [
  `Free delivery over ${formatPrice(FREE_DELIVERY_THRESHOLD)}`,
  "3-day returns",
  "Ships to 10+ countries",
  "New pieces every Month",
];

/**
 * Scrolling band of store promises. Decorative: the same details are in the
 * FAQ, so it's hidden from assistive tech. Pauses on hover.
 */
export function Marquee() {
  // Two identical halves so the -50% translate loops seamlessly.
  const half = (
    <div className="flex shrink-0 items-center gap-10 pr-10">
      {[...notes, ...notes].map((note, i) => (
        <span key={i} className="flex items-center gap-10">
          <span className="text-h5 font-medium whitespace-nowrap">{note}</span>
          <Asterisk className="size-5 text-primary" />
        </span>
      ))}
    </div>
  );

  return (
    <div
      aria-hidden
      className="group overflow-hidden bg-ink py-4 text-ink-foreground"
    >
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        {half}
        {half}
      </div>
    </div>
  );
}
