"use client";

import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import Image from "next/image";
import { useState } from "react";
import { ReportFactList } from "@/features/feedback/request/report/report-fact-list";
import type { ReportFact } from "@/features/feedback/request/report/report-facts";
import type { Screenshot } from "@/features/feedback/request/report/use-screenshots";

interface ScreenshotPreviewProps {
  facts: readonly ReportFact[];
  onClose: () => void;
  onDelete: (screenshot: Screenshot) => void;
  screenshot: Screenshot | null;
}

const FALLBACK_SIZE = { height: 900, width: 1440 } as const;

function PreviewBody({
  facts,
  onDelete,
  screenshot,
}: Omit<ScreenshotPreviewProps, "onClose" | "screenshot"> & {
  screenshot: Screenshot;
}) {
  const { annotatedUrl, filename, height, url, width } = screenshot;
  const [showsOriginal, setShowsOriginal] = useState(false);
  const address = showsOriginal ? url : (annotatedUrl ?? url);
  return (
    <>
      <DialogBody className="flex flex-col gap-5">
        {address ? (
          <Image
            alt={filename}
            className="outline-line h-auto max-h-[70dvh] w-full rounded-lg object-contain outline -outline-offset-1"
            height={height ?? FALLBACK_SIZE.height}
            src={address}
            unoptimized
            width={width ?? FALLBACK_SIZE.width}
          />
        ) : null}
        {facts.length > 0 ? <ReportFactList facts={facts} /> : null}
      </DialogBody>
      <DialogFooter>
        <Button
          className="mr-auto"
          onClick={() => onDelete(screenshot)}
          tone="danger"
          variant="ghost"
        >
          Delete
        </Button>
        {annotatedUrl && url ? (
          <Button
            aria-pressed={showsOriginal}
            onClick={() => setShowsOriginal((isOriginal) => !isOriginal)}
            variant="surface"
          >
            {showsOriginal ? "Show what they marked" : "Show without marks"}
          </Button>
        ) : null}
        {address ? (
          <ButtonLink
            download={filename}
            href={address}
            rel="noopener noreferrer"
            target="_blank"
            variant="surface"
          >
            Download
          </ButtonLink>
        ) : null}
      </DialogFooter>
    </>
  );
}

/** Full size, with the facts under it: one look and nothing to look up. */
export function ScreenshotPreview({
  facts,
  onClose,
  onDelete,
  screenshot,
}: ScreenshotPreviewProps) {
  return (
    <Dialog
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose();
        }
      }}
      open={screenshot !== null}
    >
      <DialogContent className="[--cui-popup-dialog-max-inline-size:64rem]">
        <DialogHeader>
          <DialogTitle className="truncate">
            {screenshot?.filename ?? "Screenshot"}
          </DialogTitle>
        </DialogHeader>
        {screenshot ? (
          <PreviewBody
            facts={facts}
            key={screenshot._id}
            onDelete={onDelete}
            screenshot={screenshot}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
