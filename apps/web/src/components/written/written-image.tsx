"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ImageBrokenIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { useState } from "react";
import type { ImageAlignment } from "@/lib/image-layout";
import { readImageLayout } from "@/lib/image-layout";

const SIDE: Record<ImageAlignment, string> = {
  center: "mx-auto",
  left: "me-auto",
  right: "ms-auto",
};

const FULL_WIDTH = 1440;

/**
 * A picture inside a text, at the size and side it was given in the editor.
 * The address is the writer's, so the picture may be gone.
 */
export function WrittenImage({ alt, src }: { alt: string; src: string }) {
  const [isGone, setIsGone] = useState(false);
  const { align, src: address, width } = readImageLayout(src);
  if (isGone) {
    return (
      <span className="bg-pill flex min-h-24 items-center justify-center gap-2 rounded-2xl px-4">
        <ImageBrokenIcon
          aria-hidden="true"
          className="text-muted-foreground size-5 shrink-0"
        />
        <Text as="span" size="label" tone="muted">
          {alt ? `${alt} (image unavailable)` : "Image unavailable"}
        </Text>
      </span>
    );
  }
  return (
    <Image
      alt={alt}
      className={cn("block h-auto max-w-full rounded-2xl", SIDE[align])}
      height={810}
      onError={() => setIsGone(true)}
      src={address}
      style={{ width: width ?? "auto" }}
      unoptimized
      width={FULL_WIDTH}
    />
  );
}
