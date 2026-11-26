import "server-only";

import { createHash } from "node:crypto";

/**
 * Product photos live in Cloudinary; Neon stores only the delivery URL.
 * The browser uploads straight to Cloudinary with a short-lived signature
 * made here, so the API secret never leaves the server.
 */
export const UPLOAD_FOLDER = "latpachams/products";
export const ALLOWED_FORMATS = "jpg,png,webp,avif";

function config() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  return cloudName && apiKey && apiSecret
    ? { cloudName, apiKey, apiSecret }
    : null;
}

export function cloudinaryConfigured() {
  return config() !== null;
}

export type UploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
};

/** Cloudinary's scheme: SHA-1 of the sorted "key=value&…" params + secret. */
export function signUpload(): UploadSignature | null {
  const c = config();
  if (!c) return null;
  const timestamp = Math.floor(Date.now() / 1000);
  const params: Record<string, string | number> = {
    allowed_formats: ALLOWED_FORMATS,
    folder: UPLOAD_FOLDER,
    timestamp,
  };
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return {
    cloudName: c.cloudName,
    apiKey: c.apiKey,
    timestamp,
    folder: UPLOAD_FOLDER,
    allowedFormats: ALLOWED_FORMATS,
    signature: createHash("sha1")
      .update(toSign + c.apiSecret)
      .digest("hex"),
  };
}

/**
 * Image URLs a product may use: our Cloudinary uploads, or the Unsplash
 * images the seed uses. Must match images.remotePatterns in next.config.ts.
 */
export function isAllowedImageUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.username || url.password) return false;
  if (url.hostname === "images.unsplash.com") return true;
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  return (
    !!cloudName &&
    url.hostname === "res.cloudinary.com" &&
    url.pathname.startsWith(`/${cloudName}/image/upload/`)
  );
}
