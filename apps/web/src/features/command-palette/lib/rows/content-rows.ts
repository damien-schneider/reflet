import { DotsThree } from "@phosphor-icons/react";
import type { api } from "@reflet/backend/convex/_generated/api";
import type { FunctionReturnType } from "convex/server";
import { editReleaseHref } from "@/features/changelog/lib/releases/release-links";
import type {
  SearchGroup,
  SearchRow,
} from "@/features/command-palette/lib/rows/search-row";
import { withRows } from "@/features/command-palette/lib/rows/search-row";
import type {
  ContentScope,
  ParsedSearch,
} from "@/features/command-palette/lib/search-scope";
import { narrowTo } from "@/features/command-palette/lib/search-scope";
import { STATUS_LABELS } from "@/features/surveys/lib/constants";
import { countOf } from "@/lib/count-words";
import { personName } from "@/lib/person";
import { stageLabel } from "@/lib/stage";

export type ContentResults = NonNullable<
  FunctionReturnType<typeof api.organizations.content_search.searchWorkspace>
>;

type Found<Scope extends ContentScope> = ContentResults[Scope]["items"][number];

const GROUP_LABELS = {
  conversations: "Inbox",
  people: "People",
  releases: "Changelog",
  requests: "Feedback",
  surveys: "Surveys",
} as const satisfies Record<ContentScope, string>;

const requestRow =
  (base: string) =>
  ({ id, snippet, stage, status, title }: Found<"requests">): SearchRow => ({
    id: `request-${id}`,
    mark: { kind: "product", name: "feedback" },
    meta: stage?.name ?? stageLabel(status),
    snippet: snippet || undefined,
    target: { href: `${base}/feedback/${id}`, kind: "link" },
    title,
    verb: "Open request",
  });

const conversationRow =
  (base: string) =>
  (conversation: Found<"conversations">): SearchRow => {
    const { email, id, image, lastMessageAt, name, snippet, subject } =
      conversation;
    const person = { avatarUrl: image, email, name };
    const words = [subject, snippet].filter(Boolean).join(" · ");
    return {
      id: `conversation-${id}`,
      mark: { kind: "person", person },
      metaAt: lastMessageAt,
      snippet: words || undefined,
      target: { href: `${base}/inbox?conversation=${id}`, kind: "link" },
      title: personName(person),
      verb: "Open conversation",
    };
  };

const personRow = ({
  company,
  email,
  id,
  image,
  name,
}: Found<"people">): SearchRow => {
  const person = { avatarUrl: image, email, name };
  const title = personName(person);
  return {
    id: `person-${id}`,
    mark: { kind: "person", person },
    meta: company ?? undefined,
    snippet: email && email !== title ? email : undefined,
    target: { id, kind: "person", person },
    title,
    verb: "Show what they sent",
  };
};

const RELEASE_STATE = {
  draft: "Draft",
  published: "Published",
  scheduled: "Scheduled",
} as const satisfies Record<Found<"releases">["state"], string>;

const releaseRow =
  (slug: string) =>
  ({ id, snippet, state, title, version }: Found<"releases">): SearchRow => ({
    id: `release-${id}`,
    mark: { kind: "product", name: "changelog" },
    meta: [version, RELEASE_STATE[state]].filter(Boolean).join(" · "),
    snippet: snippet || undefined,
    target: { href: editReleaseHref(slug, id), kind: "link" },
    title: title || "Untitled release",
    verb: state === "published" ? "Open release" : "Open draft",
  });

const surveyRow =
  (base: string) =>
  ({ id, responseCount, status, title }: Found<"surveys">): SearchRow => ({
    id: `survey-${id}`,
    mark: { kind: "product", name: "surveys" },
    meta: STATUS_LABELS[status],
    snippet: countOf(responseCount, "response"),
    target: { href: `${base}/surveys/${id}`, kind: "link" },
    title,
    verb: "Open survey",
  });

/** What the server found, in the order of the rail. */
export const contentGroups = (
  results: ContentResults,
  { scope, text }: ParsedSearch,
  slug: string
): SearchGroup[] => {
  const base = `/dashboard/${slug}`;
  const group = (id: ContentScope, rows: SearchRow[]): SearchGroup => {
    const { hasMore } = results[id];
    const label = GROUP_LABELS[id];
    const more: SearchRow = {
      id: `more-${id}`,
      mark: { icon: DotsThree, kind: "glyph" },
      target: { kind: "query", query: narrowTo(id, text) },
      title: `Search only in ${label}`,
      verb: "Show more",
    };
    return {
      count: `${rows.length}${hasMore ? "+" : ""}`,
      id,
      label,
      rows: hasMore && scope === null ? [...rows, more] : rows,
    };
  };
  const { conversations, people, releases, requests, surveys } = results;
  return withRows([
    group("requests", requests.items.map(requestRow(base))),
    group("conversations", conversations.items.map(conversationRow(base))),
    group("people", people.items.map(personRow)),
    group("releases", releases.items.map(releaseRow(slug))),
    group("surveys", surveys.items.map(surveyRow(base))),
  ]);
};
