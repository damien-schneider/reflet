"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  CaretDown,
  CheckCircle,
  EnvelopeSimple,
  UserCheck,
} from "@phosphor-icons/react";
import { GithubMark } from "@/components/brand/github-mark";
import { ArrowLink } from "@/components/list/arrow-link";
import { StageMenu } from "@/components/request/stage/stage-menu";
import { ConsequenceRow } from "@/features/changelog/components/publication/consequence-row";
import type { ReleaseEditing } from "@/features/changelog/hooks/editor/use-release-editing";
import {
  requestersConsequence,
  stageConsequence,
  subscribersConsequence,
  usualAnnouncement,
} from "@/features/changelog/lib/editor/announcement";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";

const HEADING_ID = "when-you-publish";

type Editing = Pick<ReleaseEditing, "choice" | "org" | "reach" | "writtenFor">;

function StageRow({ editing }: { editing: Editing }) {
  const { choice, org, writtenFor } = editing;
  const { moveRequestsTo } = choice.announcement;
  const stage = choice.stages.find(({ _id }) => _id === moveRequestsTo);
  const consequence = stageConsequence(writtenFor.requests.length, stage);
  const usual = usualAnnouncement({ ...choice, pushToGithub: false });
  const fallback = usual.moveRequestsTo ?? choice.stages.at(-1)?._id ?? null;

  return (
    <ConsequenceRow
      after={
        stage && !consequence.blockedBy ? (
          <StageMenu
            currentId={stage._id}
            onSelect={({ _id }) => choice.change({ moveRequestsTo: _id })}
            stages={choice.stages}
          >
            <Button
              className="-ms-1.5 self-start [--cui-button-padding-inline:0.375rem]"
              size="xs"
              variant="quiet"
            >
              Another stage
              <CaretDown aria-hidden="true" />
            </Button>
          </StageMenu>
        ) : undefined
      }
      billingHref={changelogLinks(org.slug).billing}
      consequence={
        org.isPublic || consequence.blockedBy
          ? consequence
          : { ...consequence, sub: "On your board" }
      }
      icon={CheckCircle}
      isOn={stage !== undefined}
      onToggle={(isOn) =>
        choice.change({ moveRequestsTo: isOn ? fallback : null })
      }
    />
  );
}

/** What everybody else gets, in one line. */
function Everybody({ org }: Pick<Editing, "org">) {
  const links = changelogLinks(org.slug);
  return org.isPublic ? (
    <div className="flex flex-col items-start gap-1">
      <Text as="p" size="caption" tone="muted">
        Everyone else reads it on your public changelog.
      </Text>
      <ArrowLink href={links.embed}>Show it inside your product</ArrowLink>
    </div>
  ) : (
    <Text as="p" size="caption" tone="muted">
      Your workspace is private, so only your team can read it.
    </Text>
  );
}

/** Who hears about it, before anybody does. */
export function WhenYouPublish({ editing }: { editing: Editing }) {
  const { choice, org, reach } = editing;
  const { announcement, change, repository } = choice;
  const billingHref = changelogLinks(org.slug).billing;

  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-3.5">
      <Text as="p" id={HEADING_ID} size="caption" tone="muted" weight="medium">
        When you publish
      </Text>
      {reach && choice.isReady ? (
        <ul aria-labelledby={HEADING_ID} className="flex flex-col gap-3.5">
          <ConsequenceRow
            billingHref={billingHref}
            consequence={subscribersConsequence(reach, org.isPublic)}
            icon={EnvelopeSimple}
            isOn={announcement.emailSubscribers}
            onToggle={(emailSubscribers) => change({ emailSubscribers })}
          />
          <ConsequenceRow
            billingHref={billingHref}
            consequence={requestersConsequence(reach, org.isPublic)}
            icon={UserCheck}
            isOn={announcement.notifyVoters}
            onToggle={(notifyVoters) => change({ notifyVoters })}
          />
          <StageRow editing={editing} />
          {repository ? (
            <ConsequenceRow
              billingHref={billingHref}
              consequence={{
                sub: `In ${repository}`,
                title: "Create the release on GitHub",
              }}
              icon={GithubMark}
              isOn={announcement.pushToGithub}
              onToggle={(pushToGithub) => change({ pushToGithub })}
            />
          ) : null}
        </ul>
      ) : (
        <Skeleton
          aria-label="Counting who hears about it"
          className="h-32 w-full"
        />
      )}
      <Everybody org={org} />
    </section>
  );
}
