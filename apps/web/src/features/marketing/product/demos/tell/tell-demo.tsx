"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  EnvelopeSimple,
  Megaphone,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useRef, useState } from "react";
import { useSequence } from "@/components/marketing/motion/use-sequence";
import { DemoWindow } from "@/features/marketing/product/demo-window";
import {
  askersOf,
  emailedPeople,
  RELEASE,
  RELEASE_NOTES,
} from "@/features/marketing/product/demos/tell/release-example";
import { ReleaseNotes } from "@/features/marketing/product/demos/tell/release-notes";

const LINE_INTERVAL_MS = 650;

function Listener({
  children,
  icon,
  title,
}: {
  children: ReactNode;
  icon: ReactNode;
  title: string;
}) {
  return (
    <li className="flex items-start gap-3">
      <span aria-hidden="true" className="text-olive mt-0.5 shrink-0">
        {icon}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <Text size="label" weight="medium">
          {title}
        </Text>
        <Text className="text-pretty" size="label" tone="muted">
          {children}
        </Text>
      </span>
    </li>
  );
}

function Listeners({ askers }: { askers: readonly string[] }) {
  return (
    <div className="flex flex-col gap-3.5">
      <Heading level={4} size="caption" tone="muted" weight="medium">
        Who hears about it
      </Heading>
      <ul className="grid gap-4 sm:grid-cols-2">
        <Listener icon={<Megaphone size={17} />} title="In your app">
          What’s New shows it to everyone.
        </Listener>
        <Listener icon={<EnvelopeSimple size={17} />} title="By email, on Pro">
          {emailedPeople(askers)}.
        </Listener>
      </ul>
    </div>
  );
}

/** A release writes itself from pull requests. You decide what it answers. */
export function TellDemo() {
  const draft = useRef<HTMLDivElement>(null);
  const { finish, isRunning, play, step } = useSequence(draft, {
    intervalMs: LINE_INTERVAL_MS,
    steps: RELEASE_NOTES.length,
  });
  const [unlinkedIds, setUnlinkedIds] = useState<readonly string[]>([]);
  const [isPublished, setIsPublished] = useState(false);
  const askers = askersOf(unlinkedIds);

  const setLinked = (requestId: string, isLinked: boolean) => {
    const others = unlinkedIds.filter((id) => id !== requestId);
    setUnlinkedIds(isLinked ? others : [...others, requestId]);
  };
  const publish = () => {
    finish();
    setIsPublished(!isPublished);
  };

  return (
    <DemoWindow
      className="flex flex-col justify-center gap-8"
      label="Example: a release drafted from pull requests"
    >
      <div
        className="bg-card shadow-raised flex flex-col gap-5 rounded-2xl p-4 sm:p-6"
        ref={draft}
      >
        <div className="flex min-h-8 items-center justify-between gap-3">
          <Text size="label" tone={isPublished ? "success" : "muted"}>
            {RELEASE.version} · {isPublished ? "Published" : "Draft"}
          </Text>
          {isPublished ? null : (
            <span className="motion-reduce:hidden">
              <Button
                onClick={isRunning ? finish : play}
                size="sm"
                variant="quiet"
              >
                {isRunning ? null : <ArrowClockwise aria-hidden />}
                {isRunning ? "Skip to the end" : "Draft it again"}
              </Button>
            </span>
          )}
        </div>
        <Heading level={3} size="heading-3" weight="semibold">
          {RELEASE.title}
        </Heading>
        <ReleaseNotes
          isPublished={isPublished}
          onLinkedChange={setLinked}
          unlinkedIds={unlinkedIds}
          written={step}
        />
      </div>
      <Listeners askers={askers} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button onClick={publish} size="md" variant="surface">
          {isPublished ? <ArrowCounterClockwise aria-hidden /> : null}
          {isPublished ? "Back to the draft" : `Publish ${RELEASE.version}`}
        </Button>
        <Text aria-live="polite" as="p" size="label" tone="muted">
          {isPublished
            ? "Published. The requests it answers are shipped."
            : "Nothing goes out before you publish."}
        </Text>
      </div>
    </DemoWindow>
  );
}
