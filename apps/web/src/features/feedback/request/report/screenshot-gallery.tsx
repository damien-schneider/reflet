"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import Image from "next/image";
import { useState } from "react";
import { DestructiveConfirmDialog } from "@/components/ui/destructive-confirm-dialog";
import type { ReportFact } from "@/features/feedback/request/report/report-facts";
import { ScreenshotPreview } from "@/features/feedback/request/report/screenshot-preview";
import type {
  Screenshot,
  ScreenshotsState,
} from "@/features/feedback/request/report/use-screenshots";

interface ScreenshotCardProps {
  isWide: boolean;
  onOpen: () => void;
  screenshot: Screenshot;
}

const FALLBACK_SIZE = { height: 900, width: 1440 } as const;

function ScreenshotCard({ isWide, onOpen, screenshot }: ScreenshotCardProps) {
  const { annotatedUrl, filename, height, url, width } = screenshot;
  const address = annotatedUrl ?? url;
  if (!address) {
    return (
      <div className="bg-well flex aspect-video items-center justify-center rounded-xl">
        <Text size="label" tone="muted">
          This picture is gone
        </Text>
      </div>
    );
  }
  return (
    <button
      aria-label={`Open ${filename}`}
      className="bg-card shadow-raised hover:shadow-lifted block w-full cursor-zoom-in overflow-hidden rounded-xl transition-shadow duration-(--duration-fast)"
      onClick={onOpen}
      type="button"
    >
      <Image
        alt=""
        className={cn(
          "outline-line w-full object-cover object-top outline -outline-offset-1",
          isWide ? "max-h-90" : "aspect-video"
        )}
        height={height ?? FALLBACK_SIZE.height}
        loading={isWide ? "eager" : "lazy"}
        src={address}
        unoptimized
        width={width ?? FALLBACK_SIZE.width}
      />
    </button>
  );
}

interface ScreenshotGalleryProps {
  facts: readonly ReportFact[];
  state: ScreenshotsState;
}

/** One picture fills the column, several share it. */
export function ScreenshotGallery({ facts, state }: ScreenshotGalleryProps) {
  const [opened, setOpened] = useState<Screenshot | null>(null);
  const [doomed, setDoomed] = useState<Screenshot | null>(null);
  const { isUploading, remove, screenshots = [] } = state;
  if (screenshots.length === 0 && !isUploading) {
    return null;
  }
  const isWide = screenshots.length + (isUploading ? 1 : 0) === 1;
  return (
    <>
      <ul className={cn("grid gap-3", !isWide && "sm:grid-cols-2")}>
        {screenshots.map((screenshot) => (
          <li key={screenshot._id}>
            <ScreenshotCard
              isWide={isWide}
              onOpen={() => setOpened(screenshot)}
              screenshot={screenshot}
            />
          </li>
        ))}
        {isUploading ? (
          <li role="status">
            <span className="sr-only">Adding the screenshot</span>
            <Skeleton aria-hidden="true" className="aspect-video w-full" />
          </li>
        ) : null}
      </ul>
      <ScreenshotPreview
        facts={facts}
        onClose={() => setOpened(null)}
        onDelete={(screenshot) => {
          setOpened(null);
          setDoomed(screenshot);
        }}
        screenshot={opened}
      />
      <DestructiveConfirmDialog
        confirmLabel="Delete screenshot"
        description="It is gone for good, for everybody on your team."
        onConfirm={() => doomed && remove(doomed)}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setDoomed(null);
          }
        }}
        open={doomed !== null}
        title="Delete this screenshot?"
      />
    </>
  );
}
