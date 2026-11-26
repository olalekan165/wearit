/**
 * Editorial site content: imagery, copy and policies. Catalogue data
 * (products, categories, stock) lives in the database; see src/db/.
 * Photos are from Unsplash (unsplash.com/license).
 */
import type { ProductImage } from "@/types/product";

/** Build an Unsplash CDN URL; `next/image` resizes it further per `sizes`. */
function unsplash(id: string) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`;
}

export const promoImage = {
  src: unsplash("1509631179647-0177331693ae"),
  alt: "Model in striped wide-leg trousers posing against a teal wall",
};

/** Editorial panel beside the staff sign-in form at /admin/login. */
export const adminLoginImage = {
  src: unsplash("1469334031218-e382a71b716b"),
  alt: "Woman holding round tinted sunglasses up to her eyes",
};

export const storyImage = {
  src: unsplash("1490481651871-ab68de25d43d"),
  alt: "Rail of neutral-toned shirts and knitwear on wooden hangers",
};

/** Two-up editorial links that close the shop page. */
export const shopEditorial = [
  {
    title: "New",
    accent: "this week",
    href: "/products?sort=newest#products",
    image: {
      src: unsplash("1539109136881-3be0616acf4b"),
      alt: "Woman in a pale blue long coat in a city square",
    },
  },
  {
    title: "The",
    accent: "sale edit",
    href: "/products?sale=1#products",
    image: {
      src: unsplash("1617137968427-85924c800a22"),
      alt: "Man in a navy suit walking past a glass building",
    },
  },
] as const;

/** Category tiles with their imagery, keyed by category slug. Names and counts come from the database. */
export const featuredCategories: {
  category: string;
  image: ProductImage;
}[] = [
  {
    category: "outerwear",
    image: {
      src: unsplash("1483985988355-763728e1935b"),
      alt: "Woman in a burgundy wool coat carrying shopping bags",
    },
  },
  {
    category: "dresses",
    image: {
      src: unsplash("1595777457583-95e059d581b8"),
      alt: "Woman in a flowing red maxi dress",
    },
  },
  {
    category: "tops",
    image: {
      src: unsplash("1564257631407-4deb1f99d992"),
      alt: "White shirt with floral embroidery, knotted at the waist",
    },
  },
  {
    category: "accessories",
    image: {
      src: unsplash("1469334031218-e382a71b716b"),
      alt: "Woman holding round tinted sunglasses up to her eyes",
    },
  },
];

export const stats = [
  { value: "12+", label: "Years in fashion" },
  { value: "150k", label: "Happy customers" },
  { value: "40", label: "Countries shipped" },
] as const;

export const testimonials = [
  {
    quote:
      "The leather jacket fits like it was made for me. It’s become the piece I reach for every single morning.",
    name: "Daniel Okafor",
    product: "Classic Leather Biker Jacket",
    location: "Lagos",
    image: {
      src: unsplash("1507003211169-0a1dd7228f2d"),
      alt: "Portrait of Daniel Okafor",
    },
  },
  {
    quote:
      "Fast delivery, beautiful packaging and the dress looked even better in person. I’ve already ordered twice more.",
    name: "Sofia Marín",
    product: "Floral Wrap Dress",
    location: "Madrid",
    image: {
      src: unsplash("1494790108377-be9c29b29330"),
      alt: "Portrait of Sofia Marín",
    },
  },
  {
    quote:
      "Good basics are hard to find. The crew tee keeps its shape wash after wash. Exactly what I wanted.",
    name: "Hannah Clarke",
    product: "Essential Crew Tee",
    location: "Manchester",
    image: {
      src: unsplash("1438761681033-6461ffad8d80"),
      alt: "Portrait of Hannah Clarke",
    },
  },
] as const;

/** Store policies, shared by the FAQ and product pages. */
export const policies = {
  delivery:
    "Standard delivery arrives in 3–5 working days. Express delivery arrives in 1–2 working days where available.",
  returns:
    "You can return unworn items with their tags within 30 days of delivery for a full refund.",
} as const;

/** Care notes shown on product pages, by category. */
export const careInstructions: Record<string, string> = {
  outerwear:
    "Dry clean or spot clean only. Hang on a wide hanger and brush off dust between wears to keep the shape.",
  tops: "Machine wash cold with similar colours and dry flat. Iron on low if needed; avoid bleach.",
  bottoms:
    "Machine wash cold inside out to keep the colour. Line dry and avoid tumble drying to prevent shrinking.",
  dresses:
    "Hand wash or use a gentle cycle at 30°C. Hang to dry and steam rather than iron delicate fabrics.",
  accessories:
    "Wipe clean with a soft, dry cloth. Store in the dust bag, away from direct sunlight and moisture.",
};

/** Fallback when a category has no specific care notes. */
export const defaultCareInstructions =
  "Follow the care label inside the garment. When in doubt, wash cold and dry flat.";

export const faqs = [
  {
    question: "How long does delivery take?",
    answer: policies.delivery,
  },
  {
    question: "What is your returns policy?",
    answer: policies.returns,
  },
  {
    question: "How do I find my size?",
    answer:
      "Each product lists its measurements, and our size guide compares them with common UK, EU and US sizes.",
  },
  {
    question: "Do you ship internationally?",
    answer:
      "Yes. We ship to over 40 countries. Duties and taxes are shown at checkout before you pay.",
  },
] as const;

/** Orders at or above this subtotal (kobo) ship free. Shown in the marquee and cart. */
export const FREE_DELIVERY_THRESHOLD = 10_000_000;
