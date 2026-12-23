import type { RequestReach } from "@/features/feedback/request/answer/reach/use-reach";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { countOf, wordFor } from "@/lib/count-words";

export interface HearsLine {
  channel: "changelog" | "email" | "notification";
  /** Nobody hears anything this way. */
  isSilent: boolean;
  text: string;
}

interface HearsInput {
  /** The first name of whoever asked. */
  name: string | null;
  reach: RequestReach;
  release: RequestDetail["release"];
}

const peopleText = (count: number, isPartial: boolean): string => {
  const people = countOf(count, "person", "people");
  return isPartial ? `more than ${people}` : people;
};

/** "1 person who voted or follows it", "11 people who voted or follow it". */
const followersText = ({ followers, isPartial }: RequestReach): string => {
  const verb = wordFor(followers, "follows", "follow");
  return `${peopleText(followers, isPartial)} who voted or ${verb} it`;
};

const capitalized = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

const moveLine = ({ name, reach }: HearsInput): HearsLine => {
  const who = name ?? "Whoever asked";
  switch (reach.author.whyNoStageNotification) {
    case null:
      return {
        channel: "notification",
        isSilent: false,
        text: `${who} gets a notification when you change the stage.`,
      };
    case "is_mover":
      return {
        channel: "notification",
        isSilent: true,
        text: "You asked for it, so nobody else hears about a new stage.",
      };
    case "cannot_open":
      return {
        channel: "notification",
        isSilent: true,
        text: `${who} can’t open this request, so they won’t hear about a new stage.`,
      };
    default:
      return {
        channel: "notification",
        isSilent: true,
        text: `${who} has no account here, so they won’t hear about a new stage.`,
      };
  }
};

const NOT_EMAILED = {
  cannot_open: (who: string) => `${who} can’t open your private workspace.`,
  no_verified_email: (who: string) => `${who} has no confirmed email.`,
  nobody: () => "",
  plan: () => "",
  team_only: () => "",
  turned_off: (who: string) => `${who} turned off emails about releases.`,
} as const;

/** Voters and followers, with the person who asked first when they get it. */
const emailedPeople = ({ name, reach }: HearsInput): string | null => {
  const { author, followers } = reach;
  const isAuthorReached =
    author.whyNoReleaseEmail === null || author.whyNoReleaseEmail === "plan";
  if (isAuthorReached) {
    const who = name ?? "Whoever asked";
    return followers > 0 ? `${who} and ${followersText(reach)}` : who;
  }
  return followers > 0 ? followersText(reach) : null;
};

const emailLine = (input: HearsInput): HearsLine => {
  const { name, reach } = input;
  const reason = reach.author.whyNoReleaseEmail;
  if (reason === "team_only") {
    return {
      channel: "email",
      isSilent: true,
      text: "Nobody by email. Only your team sees this request.",
    };
  }
  const why = reason ? NOT_EMAILED[reason](name ?? "Whoever asked") : "";
  const people = emailedPeople(input);
  if (!people && reach.isPartial && reach.releaseEmails) {
    return {
      channel: "email",
      isSilent: false,
      text: "We couldn’t count everyone who gets an email when a release ships it.",
    };
  }
  if (!people) {
    return {
      channel: "email",
      isSilent: true,
      text: `Nobody by email yet. ${why}`.trim(),
    };
  }
  const isPlural = reach.followers > 1 || people.includes(" and ");
  const emails = isPlural ? "get an email" : "gets an email";
  return {
    channel: "email",
    isSilent: !reach.releaseEmails,
    text: reach.releaseEmails
      ? `${capitalized(people)} ${emails} when a release ships it. ${why}`.trim()
      : `With Pro, ${people} ${emails} when a release ships it.`,
  };
};

const changelogLine = ({ reach, release }: HearsInput): HearsLine | null => {
  const { changelogSubscribers: count, releaseEmails } = reach;
  if (count === 0 || !releaseEmails) {
    return null;
  }
  const people = countOf(
    count,
    "changelog subscriber gets",
    "changelog subscribers get"
  );
  return {
    channel: "changelog",
    isSilent: false,
    text: release
      ? `${people} the ${release.version ?? release.title} release email.`
      : `${people} the email of the release that ships it.`,
  };
};

/** Who is told what, written from the rules the senders use. */
export const hearsLines = (input: HearsInput): HearsLine[] => {
  /** It is out: the only thing left to hear is a reply. */
  if (input.release?.publishedAt) {
    return [moveLine(input)];
  }
  const changelog = changelogLine(input);
  return [moveLine(input), emailLine(input), ...(changelog ? [changelog] : [])];
};
