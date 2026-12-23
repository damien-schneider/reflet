"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Form } from "@ctrl-ui/react/ui/form";
import {
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogFooter,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { CaretRight } from "@phosphor-icons/react";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { useId, useState } from "react";
import { FormDialog } from "@/components/ui/form/form-dialog";
import { AddressField } from "@/features/status/components/add-monitor/address-field";
import {
  hasFailed,
  submitWords,
  useAddMonitor,
} from "@/features/status/components/add-monitor/use-add-monitor";
import {
  AlertAfterField,
  AnswerFields,
  GroupField,
  IntervalField,
  NameField,
  PublicField,
  SlowField,
} from "@/features/status/components/sheet/monitor-fields";
import { submitWith } from "@/lib/submit-with";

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
  isOpen,
  isPro,
  onAdded,
  organizationId,
  plansHref,
}: AddMonitorFormProps & { isOpen: boolean; onAdded: () => void }) {
  const form = useAddMonitor({ isOpen, onAdded, organizationId });
  const [showsMore, setShowsMore] = useState(false);
  const moreId = useId();
  const fields = { draft: form.draft, onChange: form.change };
  return (
    <Form
      className="contents"
      errors={form.errors}
      onSubmit={submitWith(form.submit)}
    >
      <ResponsiveDialogBody className="flex flex-col gap-5">
        <AddressField form={form} />
        <div className="grid gap-4 sm:grid-cols-2">
          <NameField {...fields} />
          <GroupField {...fields} groupNames={groupNames} />
        </div>
        <PublicField {...fields} isFailing={hasFailed(form.test)} />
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
        </div>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
        <Button
          disabled={form.isSaving || form.test.state === "running"}
          focusableWhenDisabled
          type="submit"
          variant="solid"
        >
          {submitWords(form)}
        </Button>
      </ResponsiveDialogFooter>
    </Form>
  );
}

/** Paste an address, see it answer, done. */
export function AddMonitorDialog({
  onOpenChange,
  open,
  ...form
}: AddMonitorDialogProps) {
  return (
    <FormDialog
      description="Reflet checks the address now, then keeps checking and tells you when it stops answering."
      onOpenChange={onOpenChange}
      open={open}
      title="Add a monitor"
    >
      <AddMonitorForm
        {...form}
        isOpen={open}
        onAdded={() => onOpenChange(false)}
      />
    </FormDialog>
  );
}
