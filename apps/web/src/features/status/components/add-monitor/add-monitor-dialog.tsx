"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { CaretRight } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useId, useState } from "react";
import {
  AddressField,
  submitWords,
} from "@/features/status/components/add-monitor/address-field";
import { useAddMonitor } from "@/features/status/components/add-monitor/use-add-monitor";
import {
  AlertAfterField,
  AnswerFields,
  GroupField,
  IntervalField,
  NameField,
  PublicField,
  SlowField,
} from "@/features/status/components/sheet/monitor-fields";
import {
  nameFromUrl,
  toFullUrl,
} from "@/features/status/lib/health/monitor-draft";

interface AddMonitorDialogProps extends AddMonitorFormProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

interface AddMonitorFormProps {
  groupNames: string[];
  isPro: boolean;
  organizationId: Id<"organizations">;
  plansHref: string;
}

function AddMonitorForm({
  groupNames,
  isPro,
  onAdded,
  organizationId,
  plansHref,
}: AddMonitorFormProps & { onAdded: () => void }) {
  const form = useAddMonitor({ onAdded, organizationId });
  const [showsMore, setShowsMore] = useState(false);
  const moreId = useId();
  const fields = { draft: form.draft, onChange: form.change };
  const suggestedName = form.draft.url.trim()
    ? nameFromUrl(toFullUrl(form.draft.url))
    : "Taken from the address";
  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        form.submit();
      }}
    >
      <ResponsiveDialogBody className="flex flex-col gap-5">
        <AddressField autoFocus form={form} />
        <div className="grid gap-4 sm:grid-cols-2">
          <NameField {...fields} placeholder={suggestedName} />
          <GroupField {...fields} groupNames={groupNames} />
        </div>
        <Button
          aria-controls={moreId}
          aria-expanded={showsMore}
          className="-ms-2.75 self-start"
          onClick={() => setShowsMore(!showsMore)}
          type="button"
          variant="quiet"
        >
          <CaretRight
            aria-hidden="true"
            className={cn(
              "ease-emphasized transition-transform duration-(--duration-base) motion-reduce:transition-none",
              showsMore && "rotate-90"
            )}
          />
          How it is checked
        </Button>
        <div className="flex flex-col gap-5" hidden={!showsMore} id={moreId}>
          <div className="grid gap-4 sm:grid-cols-2">
            <IntervalField {...fields} isPro={isPro} plansHref={plansHref} />
            <SlowField {...fields} />
          </div>
          <AlertAfterField {...fields} />
          <AnswerFields {...fields} />
          <PublicField {...fields} />
        </div>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
        <Button
          disabled={
            form.draft.url.trim() === "" ||
            form.isSaving ||
            form.test.state === "running"
          }
          tone="primary"
          type="submit"
          variant="solid"
        >
          {submitWords(form)}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  );
}

/** Paste an address, see it answer, done. */
export function AddMonitorDialog({
  onOpenChange,
  open,
  ...form
}: AddMonitorDialogProps) {
  return (
    <ResponsiveDialog onOpenChange={onOpenChange} open={open}>
      <ResponsiveDialogContent dialogClassName="[--cui-popup-dialog-max-inline-size:34rem]">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Add a monitor</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Reflet asks the address first, then keeps asking and tells you when
            it stops answering.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <AddMonitorForm {...form} onAdded={() => onOpenChange(false)} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
