"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Form } from "@ctrl-ui/react/ui/form";
import { Input } from "@ctrl-ui/react/ui/input";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useState } from "react";
import { Notice } from "@/components/state/notice";
import { FormField } from "@/components/ui/form/form-field";
import { useProblems } from "@/components/ui/form/use-problems";
import {
  AlertAfterField,
  AnswerFields,
  GroupField,
  IntervalField,
  NameField,
  PublicField,
  SlowField,
} from "@/features/status/components/sheet/monitor-fields";
import type { Monitor } from "@/features/status/lib/health/health-types";
import type { MonitorDraft } from "@/features/status/lib/health/monitor-draft";
import {
  draftFromMonitor,
  monitorChanges,
  nameProblemOf,
} from "@/features/status/lib/health/monitor-draft";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { submitWith } from "@/lib/submit-with";
import { withPending } from "@/lib/with-pending";

export interface MonitorSettingsProps {
  groupNames: string[];
  isPro: boolean;
  monitor: Monitor;
  plansHref: string;
}

/** Edits a snapshot taken when the sheet opens, so live updates never overwrite typing. */
function useSettingsForm(monitor: Monitor) {
  const updateMonitor = useMutation(api.status.monitors.updateMonitor);
  const [draft, setDraft] = useState(() => draftFromMonitor(monitor));
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const changes = monitorChanges(monitor, draft);
  // One that is public under its address already may keep its name.
  const isNameRead = "isPublic" in changes || "name" in changes;
  const { errors, isReady } = useProblems({
    name: isNameRead ? nameProblemOf(draft) : null,
    url: draft.url.trim() ? null : "Enter the address to check.",
  });

  const save = () => {
    if (isSaving || !isReady()) {
      return;
    }
    withPending(setIsSaving, async () => {
      try {
        await updateMonitor({ ...changes, monitorId: monitor._id });
        setError(null);
      } catch (failure) {
        setError(
          convexErrorMessage(
            failure,
            "Couldn’t save. Your changes are still here. Try again."
          )
        );
      }
    });
  };

  return {
    change: (change: Partial<MonitorDraft>) =>
      setDraft({ ...draft, ...change }),
    draft,
    error,
    errors,
    hasChanges: Object.keys(changes).length > 0,
    isSaving,
    reset: () => {
      setDraft(draftFromMonitor(monitor));
      setError(null);
    },
    save,
  };
}

export function MonitorSettings({
  groupNames,
  isPro,
  monitor,
  plansHref,
}: MonitorSettingsProps) {
  const form = useSettingsForm(monitor);
  const fields = { draft: form.draft, onChange: form.change };
  return (
    <Form
      className="gap-5"
      errors={form.errors}
      onSubmit={submitWith(form.save)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <NameField {...fields} />
        <GroupField {...fields} groupNames={groupNames} />
      </div>
      <FormField label="Address" name="url">
        <Input
          autoCapitalize="off"
          autoComplete="off"
          inputMode="url"
          onChange={(event) => form.change({ url: event.target.value })}
          spellCheck={false}
          value={form.draft.url}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <IntervalField {...fields} isPro={isPro} plansHref={plansHref} />
        <SlowField {...fields} />
      </div>
      <AlertAfterField {...fields} />
      <AnswerFields {...fields} />
      <PublicField {...fields} />
      {form.error ? <Notice tone="error">{form.error}</Notice> : null}
      {form.hasChanges ? (
        <div className="flex justify-end gap-2">
          <Button onClick={form.reset} type="button" variant="ghost">
            Discard
          </Button>
          <Button
            disabled={form.isSaving}
            tone="primary"
            type="submit"
            variant="solid"
          >
            {form.isSaving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      ) : null}
    </Form>
  );
}
