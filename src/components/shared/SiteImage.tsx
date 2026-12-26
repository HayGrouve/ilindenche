"use client";

import * as React from "react";
import Image, { type ImageProps } from "next/image";

type SiteImageProps = Omit<ImageProps, "src" | "unoptimized" | "ref"> & {
  src: string;
};

/**
 * `next/image` that shows the original file when the resized copy cannot be
 * loaded, e.g. when the monthly image quota at Vercel is used up (HTTP 402).
 * It switches once per `src`: if the original fails too, it stays like that.
 */
export function SiteImage({ src, alt, ...props }: SiteImageProps) {
  const [attempt, setAttempt] = React.useState({ src, failed: false });
  if (attempt.src !== src) setAttempt({ src, failed: false });
  const imgRef = React.useRef<HTMLImageElement>(null);

  // Not `onError`: with it, next/image requests every photo again on mount.
  React.useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    const showOriginal = () =>
      setAttempt((prev) => (prev.failed ? prev : { ...prev, failed: true }));
    const checkFailed = () => {
      if (img.complete && img.naturalWidth === 0) showOriginal();
    };
    // Turning the phone can load another width, and Chromium fires no `error`
    // when that one fails. `decode()` settles once the photo has loaded or not.
    let timer: number | undefined;
    const checkAfterResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (img.complete) checkFailed();
        else img.decode().catch(checkFailed);
      }, 100);
    };

    // The error may have happened before hydration, with nobody listening.
    checkFailed();
    img.addEventListener("error", showOriginal);
    window.addEventListener("resize", checkAfterResize);
    return () => {
      window.clearTimeout(timer);
      img.removeEventListener("error", showOriginal);
      window.removeEventListener("resize", checkAfterResize);
    };
  }, []);

  return (
    <Image
      {...props}
      ref={imgRef}
      src={src}
      alt={alt}
      unoptimized={attempt.failed}
    />
  );
}
