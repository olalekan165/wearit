import { cn } from "@/lib/utils";

/**
 * Horizontal page frame: 1440px max, 20px gutters on mobile, 32px on tablet,
 * 40px on desktop (1360px of content at full width).
 */
export function Container({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-site px-5 md:px-8 lg:px-10",
        className,
      )}
      {...props}
    />
  );
}
