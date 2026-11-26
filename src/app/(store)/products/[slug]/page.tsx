import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";

import { ProductCard } from "@/components/product/product-card";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { Accordion, AccordionItem } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Container } from "@/components/ui/container";
import { Accent, Heading } from "@/components/ui/heading";
import { Section, SectionHeader } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import {
  careInstructions,
  defaultCareInstructions,
  policies,
} from "@/content/site";
import { getProductBySlug, getProducts, getProductSlugs } from "@/db/queries";
import {
  discountPercent,
  offersCustomSize,
  relatedProducts,
  sizesFor,
  stockStatus,
} from "@/lib/products";
import { formatPrice } from "@/lib/utils";

/** Prerender every sample product. Unknown slugs fall through to notFound(). */
export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return { title: product.name, description: product.description };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  // The URL's slug is per-link data, so it's read behind Suspense; links can
  // then prefetch one shared shell and stream the product in.
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetail params={params} />
    </Suspense>
  );
}

async function ProductDetail({
  params,
}: Pick<PageProps<"/products/[slug]">, "params">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const { image } = product;
  const category = product.category.name;
  const discount = discountPercent(product);
  const status = stockStatus(product);
  const related = relatedProducts(product, await getProducts());

  return (
    <>
      <Container className="pt-6 lg:pt-10">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Products", href: "/products" },
            {
              label: category,
              href: `/products?category=${product.category.slug}`,
            },
            { label: product.name },
          ]}
        />
      </Container>

      <Container className="grid gap-8 pt-6 pb-10 md:grid-cols-2 md:gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:pt-8 lg:pb-20">
        <div className="relative aspect-[4/5] overflow-hidden bg-surface">
          <Image
            src={image.src}
            alt={image.alt}
            fill
            preload
            sizes="(min-width: 1024px) 55vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
          {discount > 0 && status !== "sold-out" ? (
            <Badge className="absolute top-3 left-3 lg:top-5 lg:left-5">
              −{discount}%
            </Badge>
          ) : null}
        </div>

        {/* Stays in view beside the tall image on desktop. */}
        <div className="flex flex-col gap-8 md:self-start lg:sticky lg:top-32">
          <div className="flex flex-col gap-4">
            <Link
              href={`/products?category=${product.category.slug}`}
              className="self-start text-sm text-foreground/60 transition-colors hover:text-foreground"
            >
              {category}
            </Link>
            <Heading as="h1" size="h2">
              {product.name}
            </Heading>
            <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-h3 font-medium">
                {formatPrice(product.price, product.currency)}
              </span>
              {product.compareAtPrice ? (
                <>
                  <s className="text-foreground/60">
                    <span className="sr-only">Was </span>
                    {formatPrice(product.compareAtPrice, product.currency)}
                  </s>
                  <span className="text-sm font-medium text-foreground/60">
                    Save {discount}%
                  </span>
                </>
              ) : null}
            </p>
            <p className="max-w-md text-foreground/60">{product.description}</p>
          </div>

          <PurchasePanel
            slug={product.slug}
            sizes={sizesFor(product.category.slug)}
            customSize={offersCustomSize(product.category.slug)}
            status={status}
            stock={product.stock}
          />

          <div className="flex flex-col gap-2">
            <Heading as="h2" size="h6">
              Everything you need to <Accent>know</Accent>
            </Heading>
            <Accordion className="mt-2">
              <AccordionItem title="Care" size="sm" defaultOpen>
                <p>
                  {careInstructions[product.category.slug] ??
                    defaultCareInstructions}
                </p>
              </AccordionItem>
              <AccordionItem title="Delivery" size="sm">
                <p>{policies.delivery}</p>
              </AccordionItem>
              <AccordionItem title="Returns" size="sm">
                <p>{policies.returns}</p>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </Container>

      <Section tone="muted" aria-labelledby="related-title">
        <SectionHeader
          title={
            <Heading id="related-title">
              You may also <Accent>like</Accent>
            </Heading>
          }
          action={
            <TextLink
              href="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium"
            >
              See all products
              <ArrowRight aria-hidden className="size-4" />
            </TextLink>
          }
        />
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 lg:gap-x-6">
          {related.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

/** Layout-matched placeholder shown while the product streams in. */
function ProductSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading product">
      <Container className="pt-6 lg:pt-10">
        <div className="h-5 w-64 max-w-full animate-pulse rounded-full bg-surface" />
      </Container>
      <Container className="grid gap-8 pt-6 pb-10 md:grid-cols-2 md:gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:pt-8 lg:pb-20">
        <div className="aspect-[4/5] animate-pulse bg-surface" />
        <div className="flex flex-col gap-4">
          <div className="h-4 w-24 animate-pulse rounded-full bg-surface" />
          <div className="h-10 w-3/4 animate-pulse rounded-full bg-surface" />
          <div className="h-8 w-32 animate-pulse rounded-full bg-surface" />
          <div className="mt-4 h-12 w-full animate-pulse rounded-full bg-surface" />
        </div>
      </Container>
    </div>
  );
}
