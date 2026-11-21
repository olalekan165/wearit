import { Categories } from "@/components/home/categories";
import { Faq } from "@/components/home/faq";
import { Hero } from "@/components/home/hero";
import { Marquee } from "@/components/home/marquee";
import { NewArrivals } from "@/components/home/new-arrivals";
import { Promo } from "@/components/home/promo";
import { Story } from "@/components/home/story";
import { Testimonials } from "@/components/home/testimonials";
import { categoryLabels, products } from "@/data/catalog";

export default function Home() {
  return (
    <>
      <Hero />
      <Marquee />
      <NewArrivals products={products} labels={categoryLabels} />
      <Promo />
      <Categories />
      <Story />
      <Testimonials />
      <Faq />
    </>
  );
}
