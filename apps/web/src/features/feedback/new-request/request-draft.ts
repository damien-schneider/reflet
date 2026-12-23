import type { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { isTagColor } from "@reflet/backend/convex/feedback/tag_colors";
import { isFeedbackStatusValue } from "@reflet/backend/convex/shared/validators";
import type { FunctionArgs } from "convex/server";
import { z } from "zod";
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

export type DraftStage = Pick<Stage, "_id" | "name" | "semanticStatus">;

export interface NewRequestDraft {
  asker: Asker | null;
  description: string;
  isTeamOnly: boolean;
  owner: OwnerChoice | null;
  /** Null takes the stage of the place it is written in. */
  stage: DraftStage | null;
  tags: Pick<RequestTag, "_id" | "color" | "icon" | "name">[];
  title: string;
}

export const NEW_REQUEST: NewRequestDraft = {
  asker: null,
  description: "",
  isTeamOnly: false,
  owner: null,
  stage: null,
  tags: [],
  title: "",
};

const isText = (value: unknown): boolean => typeof value === "string";
const words = z.string().nullish();

/** A draft as the browser kept it through a reload. */
export const newRequestDraft: z.ZodType<NewRequestDraft> = z.object({
  asker: z
    .object({
      person: z.object({ avatarUrl: words, email: words, name: words }),
      target: z.union([
        z.object({ externalUserId: z.custom<Id<"externalUsers">>(isText) }),
        z.object({ email: z.string(), name: z.string().optional() }),
      ]),
    })
    .nullable(),
  description: z.string(),
  isTeamOnly: z.boolean(),
  owner: z.object({ id: z.string().nullable(), name: z.string() }).nullable(),
  stage: z
    .object({
      _id: z.custom<Id<"organizationStatuses">>(isText),
      name: z.string(),
      semanticStatus: z.string().refine(isFeedbackStatusValue),
    })
    .nullable(),
  tags: z.array(
    z.object({
      _id: z.custom<Id<"tags">>(isText),
      color: z.string().refine(isTagColor),
      icon: z.string().optional(),
      name: z.string(),
    })
  ),
  title: z.string(),
});

export const askerName = ({ person }: Asker): string =>
  personFirstName(person) ?? personName(person);

export const createArgs = (
  organizationId: Id<"organizations">,
  draft: NewRequestDraft
): CreateArgs => ({
  assigneeId: draft.owner?.id ?? undefined,
  description: draft.description.trim(),
  isInternal: draft.isTeamOnly || undefined,
  onBehalfOf: draft.asker?.target,
  organizationId,
  organizationStatusId: draft.stage?._id,
  tagIds: draft.tags.length > 0 ? draft.tags.map(({ _id }) => _id) : undefined,
  title: draft.title.trim(),
});
