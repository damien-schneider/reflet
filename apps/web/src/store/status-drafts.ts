import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import type { WritableAtom } from "jotai";
import { atom } from "jotai";
import { z } from "zod";
import type { KeptEdits } from "@/hooks/use-kept-edits";
import { dayTime } from "@/lib/day-time";
import type { TabKey } from "@/store/tab-atom";
import { tabAtom } from "@/store/tab-atom";

const affected = z.array(
  z.custom<Id<"statusMonitors">>((id) => typeof id === "string")
);
const incidentDraft = z.object({
  affected,
  message: z.string(),
  severity: z.enum(["minor", "major", "critical"]),
  title: z.string(),
});
const updateDraft = z.object({
  /** Somebody chose the stage. Without words, a suggested one is not kept. */
  isPicked: z.boolean().default(false),
  message: z.string(),
  /** Null until somebody writes or picks one: then the next stage is suggested. */
  stage: z
    .enum(["investigating", "identified", "monitoring", "resolved"])
    .nullable(),
});
const maintenanceDraft = z.object({
  affected,
  endsAt: dayTime,
  message: z.string(),
  startsAt: dayTime,
  title: z.string(),
});

export type IncidentDraft = z.infer<typeof incidentDraft>;
export type UpdateDraft = z.infer<typeof updateDraft>;
export type MaintenanceDraft = z.infer<typeof maintenanceDraft>;

interface Written {
  message: string;
  title?: string;
}

export interface DraftWrite<Draft> {
  /** Null once it is sent or given up. */
  draft: Draft | null;
  /** What it is for. */
  id: string;
}

export type DraftsAtom<Draft> = WritableAtom<
  Readonly<Record<string, Draft>>,
  [DraftWrite<Draft>],
  void
>;

/**
 * Texts written under stress outlive a stray click and a reload. One without
 * words is not kept, so the next one starts from what is failing by then.
 */
const draftsAtom = <Draft extends Written>(
  key: TabKey,
  schema: z.ZodType<Draft>
): DraftsAtom<Draft> => {
  const savedAtom = tabAtom<Readonly<Record<string, Draft>>>(
    key,
    z.record(z.string(), schema),
    {}
  );
  return atom(
    (get) => get(savedAtom),
    (get, set, { draft, id }: DraftWrite<Draft>) => {
      const { [id]: _replaced, ...others } = get(savedAtom);
      const hasWords = Boolean(draft?.message.trim() || draft?.title?.trim());
      set(savedAtom, draft && hasWords ? { ...others, [id]: draft } : others);
    }
  );
};

/** Unreported incidents, by workspace. */
export const incidentDraftsAtom = draftsAtom(
  "reflet:incident-drafts",
  incidentDraft
);

/** Unposted updates, by incident. */
export const updateDraftsAtom = draftsAtom(
  "reflet:incident-update-drafts",
  updateDraft
);

/**
 * By workspace while it is new, by its id while it is edited. Only what somebody
 * changed is kept, so the rest is never out of date.
 */
export const maintenanceDraftsAtom = tabAtom<KeptEdits<MaintenanceDraft>>(
  "reflet:maintenance-drafts",
  z.record(
    z.string(),
    z.object({
      from: maintenanceDraft.partial(),
      to: maintenanceDraft.partial(),
    })
  ),
  {}
);
