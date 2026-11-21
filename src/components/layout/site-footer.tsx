import { Container } from "@/components/ui/container";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-ink-foreground">
      <Container className="flex flex-col gap-2 py-10 lg:py-14">
        <p className="font-accent text-h4">{siteConfig.name}</p>
        <p className="text-sm text-ink-foreground/60">
          © {siteConfig.name}. {siteConfig.description}
        </p>
      </Container>
    </footer>
  );
}
