"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Field, FieldControl, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@ctrl-ui/react/ui/responsive-dialog";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId, useState } from "react";
import type { BoardAccess } from "@/features/roadmap/components/lane/board-access";
import { SimilarRequests } from "@/features/roadmap/components/lane/similar-requests";
import { StageSelect } from "@/features/roadmap/components/stages/stage-select";
import { useNewRequest } from "@/features/roadmap/hooks/use-new-request";
import type { BoardStage } from "@/features/roadmap/lib/board";
import { submitWith } from "@/lib/submit-with";

function TeamOnlySwitch({
  isOn,
  onChange,
}: {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <Switch
        aria-describedby={`${id}-hint`}
        checked={isOn}
        className="mt-0.5"
        id={id}
        onCheckedChange={onChange}
      />
      <label className="flex flex-col gap-0.5" htmlFor={id}>
        <Text as="span" weight="medium">
          Team only
        </Text>
        <Text as="span" id={`${id}-hint`} size="label" tone="muted">
          Customers never see it, and it carries no votes.
        </Text>
      </label>
    </div>
  );
}

interface AddRequestFormProps {
  access: BoardAccess;
  onClose: () => void;
}

/** What a team decides first, so the stage it most likely wants. */
const likelyStage = (stages: readonly BoardStage[]): BoardStage | undefined =>
  stages.find(({ semanticStatus }) => semanticStatus === "planned") ??
  stages[0];

function AddRequestForm({ access, onClose }: AddRequestFormProps) {
  const [picked, setPicked] = useState<BoardStage>();
  const stage = picked ?? likelyStage(access.stages);
  const { canSave, change, draft, error, isSaving, save, similar } =
    useNewRequest(access.organizationId);

  if (!stage) {
    return null;
  }

  const handleSubmit = async () => {
    if (await save(stage)) {
      onClose();
    }
  };

  return (
    <form className="contents" onSubmit={submitWith(handleSubmit)}>
      <ResponsiveDialogBody className="flex flex-col gap-5">
        <Field>
          <FieldLabel>What do people need?</FieldLabel>
          <FieldControl
            render={
              <Input
                autoComplete="off"
                autoFocus
                onChange={(event) => change({ title: event.target.value })}
                placeholder="Export the roadmap to CSV"
                value={draft.title}
              />
            }
          />
        </Field>
        <SimilarRequests
          onPick={(request) => {
            access.move(request, { stage });
            onClose();
          }}
          requests={similar}
          stage={stage}
        />
        <Field>
          <FieldLabel>Why, in their words</FieldLabel>
          <FieldControl
            render={
              <Textarea
                onChange={(event) =>
                  change({ description: event.target.value })
                }
                placeholder="Optional"
                rows={3}
                value={draft.description}
              />
            }
          />
        </Field>
        <StageSelect
          label="Stage"
          onChange={setPicked}
          stages={access.stages}
          value={stage}
        />
        <TeamOnlySwitch
          isOn={draft.isTeamOnly}
          onChange={(isTeamOnly) => change({ isTeamOnly })}
        />
        {error ? (
          <Text as="p" role="alert" size="label" tone="danger">
            {error}
          </Text>
        ) : null}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose>Cancel</ResponsiveDialogClose>
        <Button disabled={!canSave} type="submit" variant="solid">
          {isSaving ? "Adding…" : `Add to ${stage.name}`}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  );
}

interface AddRequestDialogProps {
  access: BoardAccess;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function AddRequestDialog({
  access,
  isOpen,
  onOpenChange,
}: AddRequestDialogProps) {
  return (
    <ResponsiveDialog onOpenChange={onOpenChange} open={isOpen}>
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Add to roadmap</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <AddRequestForm access={access} onClose={() => onOpenChange(false)} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
