import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

const tones = {
  default: "bg-background text-foreground",
  muted: "bg-surface text-foreground",
  ink: "bg-ink text-ink-foreground",
  primary: "bg-primary text-primary-foreground",
} as const;

/**
 * Full-bleed page band with the standard vertical rhythm
 * (40px mobile, 80px desktop) and a contained inner column.
 */
export function Section({
  tone = "default",
  className,
  containerClassName,
  children,
  ...props
}: React.ComponentProps<"section"> & {
  tone?: keyof typeof tones;
  containerClassName?: string;
}) {
  return (
    <section
      className={cn("py-10 lg:py-20", tones[tone], className)}
      {...props}
    >
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}

/**
 * Title row above section content: title left, action (link, tabs, arrows)
 * right on desktop; stacked on mobile and tablet. Sits 40px above the content.
 */
export function SectionHeader({
  title,
  action,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  title: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between",
        className,
      )}
      {...props}
    >
      {title}
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
