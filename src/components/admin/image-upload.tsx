"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import { ImageUp, LoaderCircle } from "lucide-react";

import { signImageUpload } from "@/app/admin/(panel)/products/actions";
import { cn } from "@/lib/utils";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Product photo picker. Uploads straight from the browser to Cloudinary with
 * a signature from the server, then reports the delivery URL.
 */
export function ImageUpload({
  value,
  alt,
  error,
  onChange,
}: {
  value: string;
  alt: string;
  error?: string;
  onChange: (url: string) => void;
}) {
  const inputId = useId();
  const statusId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const uploading = progress !== null;

  async function upload(file: File) {
    setProblem(null);
    if (!TYPES.includes(file.type))
      return setProblem("Use a JPEG, PNG, WebP or AVIF image.");
    if (file.size > MAX_BYTES)
      return setProblem("That photo is over 10 MB. Export a smaller one.");

    setProgress(0);
    const signed = await signImageUpload().catch(() => null);
    if (!signed?.ok) {
      setProgress(null);
      return setProblem(
        signed?.error ?? "Couldn't start the upload. Try again.",
      );
    }
    const { cloudName, apiKey, timestamp, folder, allowedFormats, signature } =
      signed.upload;
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", apiKey);
    body.append("timestamp", String(timestamp));
    body.append("folder", folder);
    body.append("allowed_formats", allowedFormats);
    body.append("signature", signature);

    // XHR rather than fetch, for upload progress.
    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    );
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable)
        setProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      setProgress(null);
      try {
        const response = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && response.secure_url)
          return onChange(response.secure_url);
        setProblem(response.error?.message ?? "The upload failed. Try again.");
      } catch {
        setProblem("The upload failed. Try again.");
      }
    };
    xhr.onerror = () => {
      setProgress(null);
      setProblem("Couldn't reach the image service. Check your connection.");
    };
    xhr.send(body);
  }

  const message = problem ?? error;

  return (
    <div className="flex flex-col gap-2">
      <span className="sr-only" id={`${inputId}-label`}>
        Photo
      </span>
      <div className="grid grid-cols-2 gap-3">
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files[0];
            if (file && !uploading) void upload(file);
          }}
          className={cn(
            "flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-center text-sm transition-colors",
            dragging
              ? "border-primary bg-primary/5"
              : message
                ? "border-primary"
                : "border-foreground/20 hover:bg-foreground/5",
            uploading && "pointer-events-none opacity-60",
          )}
        >
          <ImageUp aria-hidden className="size-6 text-foreground/60" />
          <span className="font-medium">
            {value ? "Replace photo" : "Upload a photo"}
          </span>
          <span className="text-foreground/60">
            Drop it here or <span className="text-primary">browse</span>
          </span>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={TYPES.join(",")}
            className="sr-only"
            disabled={uploading}
            aria-describedby={statusId}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload(file);
            }}
          />
        </label>
        <div className="relative aspect-[4/5] overflow-hidden bg-surface">
          {value ? (
            <Image
              src={value}
              alt={alt}
              fill
              sizes="(min-width: 1280px) 180px, 45vw"
              className="object-cover"
            />
          ) : (
            <span className="grid h-full place-items-center p-4 text-center text-sm text-foreground/40">
              Preview appears here
            </span>
          )}
          {uploading ? (
            <span className="absolute inset-0 grid place-items-center bg-background/70">
              <LoaderCircle aria-hidden className="size-6 animate-spin" />
            </span>
          ) : null}
        </div>
      </div>
      <p
        id={statusId}
        role="status"
        className={cn(
          "min-h-5 text-sm",
          message ? "font-medium" : "text-foreground/60",
        )}
      >
        {uploading
          ? `Uploading… ${progress}%`
          : (message ??
            "JPEG, PNG, WebP or AVIF, up to 10 MB. Portrait 4:5 looks best.")}
      </p>
    </div>
  );
}
