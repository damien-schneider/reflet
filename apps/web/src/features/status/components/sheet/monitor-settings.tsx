"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { api } from "@reflet/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Notice } from "@/components/state/notice";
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
} from "@/features/status/lib/health/monitor-draft";
import { convexErrorMessage } from "@/lib/convex-error-message";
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

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) {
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
            "Couldn’t save. Your changes are still here."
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
    <form className="flex flex-col gap-5" onSubmit={form.save}>
      <div className="grid gap-4 sm:grid-cols-2">
        <NameField {...fields} />
        <GroupField {...fields} groupNames={groupNames} />
      </div>
      <Field>
        <FieldLabel>Address</FieldLabel>
        <Input
          autoCapitalize="off"
          autoComplete="off"
          inputMode="url"
          onChange={(event) => form.change({ url: event.target.value })}
          required
          spellCheck={false}
          value={form.draft.url}
        />
      </Field>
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
    </form>
  );
}
