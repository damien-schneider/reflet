"use client";

import { Field, FieldLabel } from "@ctrl-ui/react/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { useId } from "react";
import { StageIcon } from "@/components/request/stage/stage-icon";
import type { WorkspaceStage } from "@/lib/stage";

interface StageSelectProps<Stage extends WorkspaceStage> {
  label: string;
  onChange: (stage: Stage) => void;
  stages: readonly Stage[];
  value: Stage;
}

/** One stage out of the workspace's own, as a form field. */
export function StageSelect<Stage extends WorkspaceStage>({
  label,
  onChange,
  stages,
  value,
}: StageSelectProps<Stage>) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        onValueChange={(next) => {
          const stage = stages.find(({ _id }) => _id === next);
          if (stage) {
            onChange(stage);
          }
        }}
        value={value._id}
      >
        <SelectTrigger className="w-full" id={id}>
          <SelectValue>
            <StageIcon label={value.name} status={value.semanticStatus} />
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {stages.map((stage) => (
            <SelectItem key={stage._id} value={stage._id}>
              <StageIcon label={stage.name} status={stage.semanticStatus} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
