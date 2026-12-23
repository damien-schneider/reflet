"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import Image from "next/image";
import { useState } from "react";
import { DrawnCircle } from "@/features/homepage/components/report/drawn-circle";
import { ReportFact } from "@/features/homepage/components/report/report-fact";
import type { ReportTarget } from "@/features/homepage/components/report/report-targets";
import {
  REPORT_TARGETS,
  SCREENSHOT,
} from "@/features/homepage/components/report/report-targets";

interface PointableScreenshotProps {
  onTarget: (target: ReportTarget) => void;
  target: ReportTarget;
}

function PointableScreenshot({ onTarget, target }: PointableScreenshotProps) {
  return (
    <div className="bg-card border-line shadow-floating flex justify-end overflow-hidden rounded-xl border">
      <div className="relative aspect-[1100/510] w-full max-md:w-[46rem] max-md:shrink-0">
        <Image
          alt={SCREENSHOT.alt}
          className="size-full"
          height={SCREENSHOT.height}
          sizes="(min-width: 1180px) 1100px, (min-width: 768px) 92vw, 736px"
          src={SCREENSHOT.src}
          width={SCREENSHOT.width}
        />
        <DrawnCircle mark={target.mark} />
        <fieldset>
          <legend className="sr-only">Point at something on the page</legend>
          {REPORT_TARGETS.map((entry) => (
            <span
              className={cn(
                "absolute flex [&>*]:size-full [&>*]:[--cui-button-height:100%]",
                entry.area
              )}
              key={entry.name}
            >
              <Button
                aria-label={entry.name}
                aria-pressed={entry.name === target.name}
                className="cursor-crosshair"
                onClick={() => onTarget(entry)}
                variant="ghost"
              />
            </span>
          ))}
        </fieldset>
      </div>
    </div>
  );
}

/** The visitor plays the user: point at something, see what Reflet sends. */
export function CapturedReport() {
  const [target, setTarget] = useState<ReportTarget>(REPORT_TARGETS[0]);

  return (
    <figure className="mx-auto flex w-full max-w-[68.75rem] flex-col gap-6 lg:gap-8">
      <dl className="grid gap-5 sm:grid-cols-2 lg:px-1">
        <ReportFact label="Page">
          <Text className="wrap-anywhere" weight="medium">
            app.acme.com/reports/march
          </Text>
        </ReportFact>
        <ReportFact className="sm:items-end sm:text-right" label="Pointed at">
          <span aria-live="polite" className="flex flex-col gap-0.5">
            <Text weight="medium">{target.name}</Text>
            <Text className="wrap-anywhere" mono size="caption" tone="muted">
              {target.component} {target.source}
            </Text>
          </span>
        </ReportFact>
      </dl>
      <PointableScreenshot onTarget={setTarget} target={target} />
      <dl className="grid gap-5 sm:grid-cols-[2fr_3fr] lg:px-1">
        <ReportFact label="Device">
          <Text weight="medium">
            Safari 18.2 on macOS, 1440 × 900, French, Paris time
          </Text>
        </ReportFact>
        <ReportFact label="Console, 2 errors right after the click">
          <Text className="wrap-anywhere" mono size="label" tone="danger">
            {"TypeError: undefined is not an object (evaluating 'blob.size')"}
          </Text>
        </ReportFact>
      </dl>
      <figcaption>
        <Text size="caption" tone="muted">
          An example report. Point at something else in the screenshot to see
          what changes. Components and source lines come with React apps.
        </Text>
      </figcaption>
    </figure>
  );
}
