/**
 * Sample catalogue loaded by `npm run db:seed`. The storefront reads from the
 * database; this file is only the seed source. Photos are from Unsplash
 * (unsplash.com/license).
 */

/** Build an Unsplash CDN URL; `next/image` resizes it further per `sizes`. */
function unsplash(id: string) {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=75`;
}

export type SeedCategory = { slug: string; name: string; position: number };

/** Product as written in this file; `seed.ts` maps it to table columns. */
export type SeedProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  /** Category slug. */
  category: string;
  /** Minor units: kobo for NGN (₦1 = 100 kobo). */
  price: number;
  compareAtPrice?: number;
  currency: string;
  stock: number;
  /** ISO date; becomes `published_at`. */
  addedAt: string;
  images: { src: string; alt: string }[];
};

export const seedCategories: SeedCategory[] = [
  { slug: "outerwear", name: "Outerwear", position: 0 },
  { slug: "tops", name: "Tops", position: 1 },
  { slug: "bottoms", name: "Bottoms", position: 2 },
  { slug: "dresses", name: "Dresses", position: 3 },
  { slug: "accessories", name: "Accessories", position: 4 },
];

/** In catalogue ("Featured") order: the seed inserts them in this order. */
export const seedProducts: SeedProduct[] = [
  {
    id: "p1",
    slug: "classic-leather-biker-jacket",
    name: "Classic Leather Biker Jacket",
    description: "Soft-grain leather with an asymmetric zip.",
    category: "outerwear",
    price: 18_900_000,
    compareAtPrice: 24_900_000,
    currency: "NGN",
    stock: 18,
    addedAt: "2026-11-20",
    images: [
      {
        src: unsplash("1521223890158-f9f7c3d5d504"),
        alt: "Model in a black leather biker jacket holding its lapels",
      },
    ],
  },
  {
    id: "p2",
    slug: "satin-bomber-jacket",
    name: "Satin Bomber Jacket",
    description: "Lightweight bomber in a warm rust tone.",
    category: "outerwear",
    price: 9_800_000,
    currency: "NGN",
    stock: 3,
    addedAt: "2026-11-19",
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
    price: 5_600_000,
    compareAtPrice: 7_000_000,
    currency: "NGN",
    stock: 24,
    addedAt: "2026-11-18",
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
    price: 2_400_000,
    currency: "NGN",
    stock: 12,
    addedAt: "2026-11-17",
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
    price: 6_400_000,
    currency: "NGN",
    stock: 30,
    addedAt: "2026-11-16",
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
    price: 7_200_000,
    compareAtPrice: 9_000_000,
    currency: "NGN",
    stock: 16,
    addedAt: "2026-11-14",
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
    price: 8_800_000,
    currency: "NGN",
    stock: 2,
    addedAt: "2026-11-13",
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
    price: 13_500_000,
    currency: "NGN",
    stock: 22,
    addedAt: "2026-11-12",
    images: [
      {
        src: unsplash("1584917865442-de89df76afd3"),
        alt: "Red leather top-handle bag on a display stand",
      },
    ],
  },
  {
    id: "p9",
    slug: "field-utility-jacket",
    name: "Field Utility Jacket",
    description: "Washed cotton twill with four patch pockets.",
    category: "outerwear",
    price: 13_800_000,
    currency: "NGN",
    stock: 14,
    addedAt: "2026-11-10",
    images: [
      {
        src: unsplash("1544022613-e87ca75a784a"),
        alt: "Olive utility jacket worn over a white hoodie",
      },
    ],
  },
  {
    id: "p10",
    slug: "belted-camel-trench",
    name: "Belted Camel Trench",
    description: "Double-breasted trench with a tie waist.",
    category: "outerwear",
    price: 21_500_000,
    currency: "NGN",
    stock: 27,
    addedAt: "2026-11-06",
    images: [
      {
        src: unsplash("1539533018447-63fcce2678e3"),
        alt: "Camel trench coat with a tie belt, worn on stone steps",
      },
    ],
  },
  {
    id: "p11",
    slug: "windowpane-check-blazer",
    name: "Windowpane Check Blazer",
    description: "Tailored wool-blend blazer in blue check.",
    category: "outerwear",
    price: 17_900_000,
    compareAtPrice: 22_900_000,
    currency: "NGN",
    stock: 0,
    addedAt: "2026-10-28",
    images: [
      {
        src: unsplash("1594938298603-c8148c4dae35"),
        alt: "Blue windowpane check blazer and waistcoat",
      },
    ],
  },
  {
    id: "p12",
    slug: "brushed-cotton-sweatshirt",
    name: "Brushed Cotton Sweatshirt",
    description: "Loopback cotton with a brushed inside.",
    category: "tops",
    price: 5_800_000,
    currency: "NGN",
    stock: 19,
    addedAt: "2026-11-09",
    images: [
      {
        src: unsplash("1620799140408-edc6dcb6d633"),
        alt: "White crew-neck sweatshirt laid flat",
      },
    ],
  },
  {
    id: "p13",
    slug: "tangerine-crew-sweatshirt",
    name: "Tangerine Crew Sweatshirt",
    description: "Garment-dyed crew in a bright orange.",
    category: "tops",
    price: 6_200_000,
    currency: "NGN",
    stock: 11,
    addedAt: "2026-11-03",
    images: [
      {
        src: unsplash("1578587018452-892bacefd3f2"),
        alt: "Model in an orange sweatshirt tucked into jeans",
      },
    ],
  },
  {
    id: "p14",
    slug: "dot-print-chambray-shirt",
    name: "Dot Print Chambray Shirt",
    description: "Light chambray with a scattered dot print.",
    category: "tops",
    price: 6_900_000,
    currency: "NGN",
    stock: 35,
    addedAt: "2026-10-30",
    images: [
      {
        src: unsplash("1596755094514-f87e34085b2c"),
        alt: "Blue dot-print chambray shirt on a hanger",
      },
    ],
  },
  {
    id: "p15",
    slug: "crisp-poplin-shirt",
    name: "Crisp Poplin Shirt",
    description: "Classic white shirt in cotton poplin.",
    category: "tops",
    price: 5_400_000,
    compareAtPrice: 6_800_000,
    currency: "NGN",
    stock: 0,
    addedAt: "2026-10-21",
    images: [
      {
        src: unsplash("1603252109303-2751441dd157"),
        alt: "White poplin shirt on a clothes rail",
      },
    ],
  },
  {
    id: "p16",
    slug: "belted-floral-midi-dress",
    name: "Belted Floral Midi Dress",
    description: "Full-skirted midi with a self-tie belt.",
    category: "dresses",
    price: 11_800_000,
    currency: "NGN",
    stock: 13,
    addedAt: "2026-11-08",
    images: [
      {
        src: unsplash("1572804013309-59a88b7e92f1"),
        alt: "Model in a red floral midi dress against a yellow wall",
      },
    ],
  },
  {
    id: "p17",
    slug: "off-shoulder-mini-dress",
    name: "Off-Shoulder Mini Dress",
    description: "Tiered cotton mini with a ruffled neckline.",
    category: "dresses",
    price: 7_900_000,
    compareAtPrice: 9_900_000,
    currency: "NGN",
    stock: 20,
    addedAt: "2026-11-01",
    images: [
      {
        src: unsplash("1515372039744-b8f02a3ae446"),
        alt: "Model in a white off-shoulder mini dress on outdoor steps",
      },
    ],
  },
  {
    id: "p18",
    slug: "corduroy-shirt-dress",
    name: "Corduroy Shirt Dress",
    description: "Fine-wale corduroy in deep burgundy.",
    category: "dresses",
    price: 10_400_000,
    currency: "NGN",
    stock: 26,
    addedAt: "2026-10-25",
    images: [
      {
        src: unsplash("1585487000160-6ebcfceb0d03"),
        alt: "Model in a burgundy corduroy shirt dress",
      },
    ],
  },
  {
    id: "p19",
    slug: "straight-leg-dark-denim",
    name: "Straight-Leg Dark Denim",
    description: "Rigid indigo denim with a straight leg.",
    category: "bottoms",
    price: 8_800_000,
    currency: "NGN",
    stock: 15,
    addedAt: "2026-11-07",
    images: [
      {
        src: unsplash("1624378439575-d8705ad7ae80"),
        alt: "Dark indigo straight-leg jeans laid flat",
      },
    ],
  },
  {
    id: "p20",
    slug: "high-rise-wide-leg-jeans",
    name: "High-Rise Wide-Leg Jeans",
    description: "Mid-wash denim with a long, wide leg.",
    category: "bottoms",
    price: 9_600_000,
    currency: "NGN",
    stock: 21,
    addedAt: "2026-11-02",
    images: [
      {
        src: unsplash("1598554747436-c9293d6a588f"),
        alt: "Model in high-rise wide-leg jeans and a white tee",
      },
    ],
  },
  {
    id: "p21",
    slug: "distressed-denim-shorts",
    name: "Distressed Denim Shorts",
    description: "Light-wash shorts with a rolled hem.",
    category: "bottoms",
    price: 4_600_000,
    compareAtPrice: 5_800_000,
    currency: "NGN",
    stock: 17,
    addedAt: "2026-10-18",
    images: [
      {
        src: unsplash("1591195853828-11db59a44f6b"),
        alt: "Light-wash distressed denim shorts",
      },
    ],
  },
  {
    id: "p22",
    slug: "woven-basket-bag",
    name: "Woven Basket Bag",
    description: "Rattan body with an orange leather flap.",
    category: "accessories",
    price: 11_200_000,
    currency: "NGN",
    stock: 28,
    addedAt: "2026-11-05",
    images: [
      {
        src: unsplash("1590874103328-eac38a683ce7"),
        alt: "Orange woven basket bag with a top handle",
      },
    ],
  },
  {
    id: "p23",
    slug: "round-wire-sunglasses",
    name: "Round Wire Sunglasses",
    description: "Gold wire frames with green lenses.",
    category: "accessories",
    price: 4_800_000,
    currency: "NGN",
    stock: 4,
    addedAt: "2026-10-27",
    images: [
      {
        src: unsplash("1511499767150-a48a237f0083"),
        alt: "Round gold wire sunglasses with green lenses",
      },
    ],
  },
  {
    id: "p24",
    slug: "washed-cotton-cap",
    name: "Washed Cotton Cap",
    description: "Six-panel cap in faded charcoal.",
    category: "accessories",
    price: 2_800_000,
    currency: "NGN",
    stock: 12,
    addedAt: "2026-10-22",
    images: [
      {
        src: unsplash("1521369909029-2afed882baee"),
        alt: "Washed charcoal cotton baseball cap",
      },
    ],
  },
  {
    id: "p25",
    slug: "statement-drop-earrings",
    name: "Statement Drop Earrings",
    description: "Crystal drops set around a blue stone.",
    category: "accessories",
    price: 3_600_000,
    compareAtPrice: 4_800_000,
    currency: "NGN",
    stock: 23,
    addedAt: "2026-10-15",
    images: [
      {
        src: unsplash("1535632066927-ab7c9ab60908"),
        alt: "Crystal drop earrings with blue stones on a leaf",
      },
    ],
  },
];
