"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { ArrowCounterClockwise, CheckCircle } from "@phosphor-icons/react";
import { useState } from "react";
import { Audience } from "@/features/homepage/components/tell/audience";
import {
  EmailCard,
  NotificationCard,
  WhatsNewCard,
} from "@/features/homepage/components/tell/message-cards";
import {
  EVERYONE_TURNS,
  FOLLOWER_TURNS,
  POSTER_TURNS,
  RELEASE,
} from "@/features/homepage/components/tell/tell-audiences";

function ReleaseNote({
  isPublished,
  onToggle,
}: {
  isPublished: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-8">
      <Text
        aria-hidden="true"
        className="-ml-[0.04em] [--text-display--font-weight:600] [--text-display--letter-spacing:-0.025em] [--text-display--line-height:0.86] [--text-display:clamp(6rem,2rem+16vw,14rem)]"
        size="display"
        weight="semibold"
      >
        {RELEASE.version}
      </Text>
      <div className="flex max-w-[36rem] flex-col gap-4">
        <Text size="label" tone="muted">
          {isPublished ? `Published ${RELEASE.date}` : "Draft"}
        </Text>
        <Heading level={3} size="heading-2" weight="medium">
          {RELEASE.title}
        </Heading>
        <div className="text-prose">
          <Text as="p" size="body-lg">
            {RELEASE.note}
          </Text>
        </div>
        <span className="flex items-start gap-2">
          <CheckCircle
            aria-hidden
            className="text-olive mt-0.5 shrink-0"
            size={17}
          />
          <Text>Answers “{RELEASE.answers}”, 2 votes</Text>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          onClick={onToggle}
          size="lg"
          tone={isPublished ? undefined : "primary"}
          variant={isPublished ? "surface" : "solid"}
        >
          {isPublished ? <ArrowCounterClockwise aria-hidden /> : null}
          {isPublished ? "Back to the draft" : `Publish ${RELEASE.version}`}
        </Button>
        <Text size="label" tone="muted">
          Drafted from the commits since v2.13.
        </Text>
      </div>
      <p className="sr-only" role="status">
        {isPublished
          ? "Published. Everyone sees it in the app, voters and followers get an email."
          : ""}
      </p>
    </div>
  );
}

/** Press publish and watch who hears about it, and where. */
export function ReleaseDesk() {
  const [isPublished, setIsPublished] = useState(false);
  return (
    <div className="grid gap-x-12 gap-y-16 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,35rem)] xl:gap-x-20">
      <ReleaseNote
        isPublished={isPublished}
        onToggle={() => setIsPublished(!isPublished)}
      />
      <ul className="flex flex-col gap-7 lg:pt-4">
        <Audience
          className="lg:max-w-108"
          copy="What’s New in your app, your changelog and GitHub releases."
          isTold={isPublished}
          name="Everyone"
          told="Live in the app at 11:20"
          turns={EVERYONE_TURNS}
        >
          <WhatsNewCard />
        </Audience>
        <Audience
          className="lg:max-w-108 lg:self-end"
          copy="A notification when its status changes, with a Reflet account."
          isTold
          name="Whoever posted it on your board"
          told="Already told, when the fix was merged"
          turns={POSTER_TURNS}
        >
          <NotificationCard />
        </Audience>
        <Audience
          className="lg:max-w-108 lg:self-center"
          copy="An email when the release that answers it goes out."
          isTold={isPublished}
          name="Voters and followers"
          plan="Pro"
          told="Emailed at 11:20"
          turns={FOLLOWER_TURNS}
        >
          <EmailCard />
        </Audience>
      </ul>
    </div>
  );
}
