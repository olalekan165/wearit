import { Categories } from "@/components/home/categories";
import { Faq } from "@/components/home/faq";
import { Hero } from "@/components/home/hero";
import { Marquee } from "@/components/home/marquee";
import { NewArrivals } from "@/components/home/new-arrivals";
import { Promo } from "@/components/home/promo";
import { Story } from "@/components/home/story";
import { Testimonials } from "@/components/home/testimonials";
import { getCategories, getProducts } from "@/db/queries";
import { sortProducts } from "@/lib/products";

export default async function Home() {
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories(),
  ]);

  return (
    <>
      <Hero />
      <Marquee />
      <NewArrivals
        products={sortProducts(products, "newest")}
        categories={categories}
        seeAll={{ label: "See all new arrivals", href: "/new-arrivals" }}
      />
      <Promo />
      <Categories />
      <Story />
      <Testimonials />
      <Faq />
    </>
  );
}
