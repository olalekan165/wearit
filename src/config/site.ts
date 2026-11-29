export const siteConfig = {
  name: "Latpachams",
  description: "Clothing and accessories, delivered.",
  tagline:
    "Timeless pieces, vintage-inspired details, and bold styles made for today.",
  nav: [
    { label: "Home", href: "/" },
    { label: "New arrivals", href: "/new-arrivals" },
    { label: "Products", href: "/products" },
    { label: "Testimonial", href: "/#testimonials" },
    { label: "FAQ", href: "/#faq" },
  ],
  // Placeholder URLs: point these at the store's real profiles.
  social: [
    { label: "Instagram", href: "https://www.instagram.com/" },
    { label: "Twitter", href: "https://x.com/" },
    { label: "Tiktok", href: "https://www.tiktok.com/" },
    { label: "Facebook", href: "https://www.facebook.com/" },
  ],
} as const;
