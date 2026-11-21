import { CategoryCard } from "@/components/product/category-card";
import { Accent, Heading } from "@/components/ui/heading";
import { Section, SectionHeader } from "@/components/ui/section";
import { featuredCategories } from "@/content/site";
import { getCategories } from "@/db/queries";

/** Tiles for the featured categories; names and counts come from the database. */
export async function Categories() {
  const categories = await getCategories();
  const bySlug = new Map(categories.map((c) => [c.slug, c]));
  const tiles = featuredCategories.flatMap(({ category, image }) => {
    const match = bySlug.get(category);
    return match ? [{ ...match, image }] : [];
  });

  return (
    <Section id="categories" aria-labelledby="categories-title">
      <SectionHeader
        title={
          <Heading id="categories-title">
            Shop by <Accent>category</Accent>
          </Heading>
        }
      />
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:gap-6">
        {tiles.map((tile) => (
          <li key={tile.slug}>
            <CategoryCard
              href={`/products?category=${tile.slug}`}
              title={tile.name}
              count={tile.productCount}
              image={tile.image}
            />
          </li>
        ))}
      </ul>
    </Section>
  );
}
