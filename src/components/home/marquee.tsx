import { Asterisk } from "lucide-react";

const words = [
  "Timeless",
  "Considered",
  "Bold",
  "Everyday",
  "Crafted",
  "Modern",
];

/** Decorative scrolling keyword band. Hidden from assistive tech. */
export function Marquee() {
  // Two identical halves so the -50% translate loops seamlessly.
  const half = (
    <div className="flex shrink-0 items-center gap-8 pr-8">
      {words.map((word) => (
        <span key={word} className="flex items-center gap-8">
          <span className="text-h3 font-medium">{word}</span>
          <Asterisk className="size-6 text-primary" />
        </span>
      ))}
    </div>
  );

  return (
    <div
      aria-hidden
      className="overflow-hidden bg-ink py-5 text-ink-foreground"
    >
      <div className="flex w-max animate-marquee">
        {half}
        {half}
      </div>
    </div>
  );
}
