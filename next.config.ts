import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // forbidden() for admin pages a role can't use.
    authInterrupts: true,
  },
  images: {
    // Seed imagery is served from Unsplash's CDN.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      // Product photos uploaded from /admin. Deliberately not tied to
      // CLOUDINARY_CLOUD_NAME: this config is read once at startup, so an env
      // change would otherwise break previews until a restart. Which cloud a
      // product may use is enforced on save (isAllowedImageUrl in
      // src/lib/cloudinary.ts).
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/*/image/upload/**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
