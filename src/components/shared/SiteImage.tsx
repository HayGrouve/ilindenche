"use client";

import * as React from "react";
import Image, { type ImageProps } from "next/image";

/**
 * `next/image` hides the alt text until it hears that the photo failed. Before
 * hydration nobody listens, so such a photo would leave an empty frame.
 */
function showAltIfFailed(img: HTMLImageElement | null) {
  if (img?.complete && img.naturalWidth === 0) img.style.color = "";
}

/**
 * `next/image` that also shows the alt text of a photo that failed before
 * hydration. Not `onError`: with it, next/image requests every photo again on
 * mount.
 */
export function SiteImage({
  alt,
  ...props
}: Omit<ImageProps, "ref" | "onError">) {
  return <Image {...props} alt={alt} ref={showAltIfFailed} />;
}
