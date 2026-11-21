/**
 * Sample storefront content for UI work. Replace with real data once the
 * catalogue/data layer exists. Photos are from Unsplash (unsplash.com/license).
 */
import type { Product, ProductCategory } from "@/types/product";

/** Build an Unsplash CDN URL; `next/image` resizes it further per `sizes`. */
function unsplash(id: string) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`;
}

export const heroImage = {
  src: unsplash("1515886657613-9f3515b0c78f"),
  alt: "Model in a yellow cropped hoodie and matching joggers against a blue sky",
};

export const promoImage = {
  src: unsplash("1509631179647-0177331693ae"),
  alt: "Model in striped wide-leg trousers posing against a teal wall",
};

export const storyImage = {
  src: unsplash("1490481651871-ab68de25d43d"),
  alt: "Rail of neutral-toned shirts and knitwear on wooden hangers",
};

export const categoryLabels: Record<ProductCategory, string> = {
  outerwear: "Outerwear",
  tops: "Tops",
  bottoms: "Bottoms",
  dresses: "Dresses",
  accessories: "Accessories",
};

export const featuredCategories = [
  {
    title: "Women",
    count: 120,
    image: {
      src: unsplash("1539109136881-3be0616acf4b"),
      alt: "Woman in a pale blue long coat in a city square",
    },
  },
  {
    title: "Men",
    count: 86,
    image: {
      src: unsplash("1617137968427-85924c800a22"),
      alt: "Man in a navy suit walking past a glass building",
    },
  },
  {
    title: "Outerwear",
    count: 42,
    image: {
      src: unsplash("1483985988355-763728e1935b"),
      alt: "Woman in a burgundy wool coat carrying shopping bags",
    },
  },
  {
    title: "Accessories",
    count: 64,
    image: {
      src: unsplash("1469334031218-e382a71b716b"),
      alt: "Woman holding round tinted sunglasses up to her eyes",
    },
  },
] as const;

export const products: Product[] = [
  {
    id: "p1",
    slug: "classic-leather-biker-jacket",
    name: "Classic Leather Biker Jacket",
    description: "Soft-grain leather with an asymmetric zip.",
    category: "outerwear",
    price: 18900,
    compareAtPrice: 24900,
    currency: "USD",
    images: [
      {
        src: unsplash("1551028719-00167b16eac5"),
        alt: "Black leather biker jacket laid on white sheets",
      },
    ],
  },
  {
    id: "p2",
    slug: "satin-bomber-jacket",
    name: "Satin Bomber Jacket",
    description: "Lightweight bomber in a warm rust tone.",
    category: "outerwear",
    price: 9800,
    currency: "USD",
    images: [
      {
        src: unsplash("1591047139829-d91aecb6caea"),
        alt: "Rust satin bomber jacket on a hanger",
      },
    ],
  },
  {
    id: "p3",
    slug: "crochet-fringe-poncho",
    name: "Crochet Fringe Poncho",
    description: "Open-knit cotton poncho with a fringed hem.",
    category: "tops",
    price: 5600,
    compareAtPrice: 7000,
    currency: "USD",
    images: [
      {
        src: unsplash("1434389677669-e08b4cac3105"),
        alt: "Cream crochet poncho with fringe on a wooden hanger",
      },
    ],
  },
  {
    id: "p4",
    slug: "essential-crew-tee",
    name: "Essential Crew Tee",
    description: "Heavyweight cotton tee with a relaxed fit.",
    category: "tops",
    price: 2400,
    currency: "USD",
    images: [
      {
        src: unsplash("1521572163474-6864f9cf17ab"),
        alt: "Model wearing a plain white crew-neck T-shirt",
      },
    ],
  },
  {
    id: "p5",
    slug: "heather-pullover-hoodie",
    name: "Heather Pullover Hoodie",
    description: "Brushed fleece hoodie in heather grey.",
    category: "tops",
    price: 6400,
    currency: "USD",
    images: [
      {
        src: unsplash("1556821840-3a63f95609a7"),
        alt: "Person seen from behind wearing a grey hoodie outdoors",
      },
    ],
  },
  {
    id: "p6",
    slug: "blush-cargo-jogger",
    name: "Blush Cargo Jogger",
    description: "Fluid cargo trousers with cuffed ankles.",
    category: "bottoms",
    price: 7200,
    compareAtPrice: 9000,
    currency: "USD",
    images: [
      {
        src: unsplash("1594633312681-425c7b97ccd1"),
        alt: "Model wearing blush pink cargo joggers",
      },
    ],
  },
  {
    id: "p7",
    slug: "floral-wrap-dress",
    name: "Floral Wrap Dress",
    description: "Floaty midi dress in a rose print.",
    category: "dresses",
    price: 8800,
    currency: "USD",
    images: [
      {
        src: unsplash("1496747611176-843222e1e57c"),
        alt: "Floral print wrap dress moving in the breeze by the sea",
      },
    ],
  },
  {
    id: "p8",
    slug: "structured-top-handle-bag",
    name: "Structured Top-Handle Bag",
    description: "Glossy red leather with a polished clasp.",
    category: "accessories",
    price: 13500,
    currency: "USD",
    images: [
      {
        src: unsplash("1584917865442-de89df76afd3"),
        alt: "Red leather top-handle bag on a display stand",
      },
    ],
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
    location: "Manchester",
    image: {
      src: unsplash("1438761681033-6461ffad8d80"),
      alt: "Portrait of Hannah Clarke",
    },
  },
] as const;

export const faqs = [
  {
    question: "How long does delivery take?",
    answer:
      "Standard delivery arrives in 3–5 working days. Express delivery arrives in 1–2 working days where available.",
  },
  {
    question: "What is your returns policy?",
    answer:
      "You can return unworn items with their tags within 30 days of delivery for a full refund.",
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
