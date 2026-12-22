import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_TITLE_LENGTH } from "@reflet/backend/convex/shared/constants";
import type { FunctionArgs } from "convex/server";
import type { OwnerChoice } from "@/features/feedback/actions/use-assign-owner";
import type { RequestTag, Stage } from "@/features/feedback/workspace/types";
import type { Person } from "@/lib/person";
import { personFirstName, personName } from "@/lib/person";

type CreateArgs = FunctionArgs<typeof api.feedback.mutations.create>;

/** Who a teammate writes for: a known customer, or an email nobody knows yet. */
export interface Asker {
  person: Person;
  target: NonNullable<CreateArgs["onBehalfOf"]>;
}

export interface NewRequestDraft {
  asker: Asker | null;
  attachments: string[];
  description: string;
  isTeamOnly: boolean;
  owner: OwnerChoice | null;
  /** Null takes the stage the workspace starts requests in. */
  stage: Pick<Stage, "_id" | "name" | "semanticStatus"> | null;
  tags: Pick<RequestTag, "_id" | "color" | "icon" | "name">[];
  title: string;
}

export const NEW_REQUEST: NewRequestDraft = {
  asker: null,
  attachments: [],
  description: "",
  isTeamOnly: false,
  owner: null,
  stage: null,
  tags: [],
  title: "",
};

export const askerName = ({ person }: Asker): string =>
  personFirstName(person) ?? personName(person);

/** Why the draft cannot be added yet, or null when it can. */
export const draftProblem = ({ title }: NewRequestDraft): string | null => {
  const { length } = title.trim();
  if (length === 0) {
    return "Say in a few words what people need.";
  }
  return length > MAX_TITLE_LENGTH
    ? `The title is ${length - MAX_TITLE_LENGTH} characters too long.`
    : null;
};

export const createArgs = (
  organizationId: Id<"organizations">,
  draft: NewRequestDraft
): CreateArgs => ({
  assigneeId: draft.owner?.id ?? undefined,
  attachments: draft.attachments.length > 0 ? draft.attachments : undefined,
  description: draft.description.trim(),
  isInternal: draft.isTeamOnly || undefined,
  onBehalfOf: draft.asker?.target,
  organizationId,
  organizationStatusId: draft.stage?._id,
  tagIds: draft.tags.length > 0 ? draft.tags.map(({ _id }) => _id) : undefined,
  title: draft.title.trim(),
});
