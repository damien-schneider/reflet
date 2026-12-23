"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { BellIcon, BellRingingIcon } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { RelativeAge } from "@/components/list/relative-age";
import { PersonAvatar } from "@/components/person/person-avatar";
import { useFollow } from "@/features/feedback/request/bar/use-follow";
import { useSignInFor } from "@/features/portal/hooks/use-sign-in-for";
import type { IdeaDetail } from "@/features/portal/idea/use-idea";
import { IdeaVote } from "@/features/portal/ideas/vote/idea-vote";
import { showVote } from "@/features/portal/ideas/vote/show-vote";
import { portalPerson } from "@/features/portal/lib/portal-person";
import type { PortalViewer } from "@/features/portal/shell/nav/use-portal-viewer";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { personName } from "@/lib/person";

function FollowButton({
  idea,
  viewer,
}: {
  idea: IdeaDetail;
  viewer: PortalViewer;
}) {
  const signInFor = useSignInFor();
  const { isFollowing, isKnown, toggleFollow } = useFollow(idea._id);
  const isPerson = viewer.kind === "person";
  const BellMark = isFollowing ? BellRingingIcon : BellIcon;
  return (
    <Button
      aria-pressed={isPerson && isKnown ? isFollowing : undefined}
      className="shrink-0 pointer-coarse:min-h-11"
      onClick={
        isPerson
          ? toggleFollow
          : () => signInFor({ feedbackId: idea._id, kind: "follow" })
      }
      variant={isFollowing ? "surface" : "quiet"}
    >
      <BellMark aria-hidden="true" />
      {isFollowing ? "Following" : "Follow"}
    </Button>
  );
}

/** Votes against an idea are from before the redesign. They can be undone. */
function VoteAgainst({ idea }: { idea: IdeaDetail }) {
  const toggle = useMutation(api.feedback.votes.toggle).withOptimisticUpdate(
    showVote
  );
  if (idea.userVoteType !== "downvote") {
    return null;
  }
  const takeBack = async () => {
    try {
      await toggle({ feedbackId: idea._id, voteType: "downvote" });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t take your vote back. Try again.")
      );
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-x-1">
      <Text as="p" size="label" tone="muted">
        You voted against this idea.
      </Text>
      <Button onClick={takeBack} size="sm" variant="ghost">
        Take it back
      </Button>
    </div>
  );
}

/** What is asked, by whom, and how many want it too. */
export function IdeaHead({
  idea,
  viewer,
}: {
  idea: IdeaDetail;
  viewer: PortalViewer;
}) {
  const author = portalPerson(idea.author);
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center gap-3.5">
        <IdeaVote
          className="shrink-0"
          idea={{ ...idea, voteType: idea.userVoteType }}
        />
        <Heading className="min-w-0 text-balance" level={1} size="heading-2">
          {idea.title}
        </Heading>
      </div>
      <VoteAgainst idea={idea} />
      <div className="flex items-center gap-2.5">
        <PersonAvatar person={author} size={28} />
        <Text as="p" className="min-w-0 truncate" weight="medium">
          {personName(author)}
        </Text>
        <RelativeAge at={idea.createdAt} />
        <div className="ms-auto">
          <FollowButton idea={idea} viewer={viewer} />
        </div>
      </div>
    </div>
  );
}
