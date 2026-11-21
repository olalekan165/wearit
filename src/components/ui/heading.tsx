import { cn } from "@/lib/utils";

const sizes = {
  display: "text-display font-medium uppercase",
  h1: "text-h1",
  h2: "text-h2",
  h3: "text-h3",
  h4: "text-h4",
  h5: "text-h5",
  h6: "text-h6",
} as const;

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "p" | "span";

/**
 * Semantic level (`as`) and visual size (`size`) are independent, so a page
 * can keep a correct outline while sections share one look.
 */
export function Heading({
  as: Tag = "h2",
  size,
  className,
  ...props
}: React.ComponentProps<"h2"> & {
  as?: HeadingTag;
  size?: keyof typeof sizes;
}) {
  const resolved = size ?? (Tag in sizes ? (Tag as keyof typeof sizes) : "h2");
  return (
    <Tag className={cn("font-medium", sizes[resolved], className)} {...props} />
  );
}

/** Italic serif emphasis for one or two words inside a heading. */
export function Accent({ className, ...props }: React.ComponentProps<"em">) {
  return <em className={cn("font-accent", className)} {...props} />;
}
