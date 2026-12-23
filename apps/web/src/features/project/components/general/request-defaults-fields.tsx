import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowLink } from "@/components/list/arrow-link";
import { TextMenu } from "@/components/list/text-menu";
import { StageGlyph } from "@/components/request/stage/stage-glyph";
import type { GeneralFieldProps } from "@/features/project/components/general/general-field-props";
import { OptionRow } from "@/features/project/components/option-row";
import { startingStages } from "@/features/project/lib/general-values";
import type { WorkspaceStage } from "@/lib/stage";
import { orderStages, stageLabel } from "@/lib/stage";

interface RequestDefaultsFieldsProps extends GeneralFieldProps {
  roadmapHref: string;
  stages: readonly WorkspaceStage[];
}

export function RequestDefaultsFields({
  isReadOnly,
  onEdit,
  roadmapHref,
  stages,
  values,
}: RequestDefaultsFieldsProps) {
  const choices = startingStages(stages, values.defaultStatus);
  const current =
    choices.find((choice) => choice.value === values.defaultStatus)?.label ??
    stageLabel(values.defaultStatus);

  return (
    <>
      <OptionRow
        hint={
          values.requireApproval
            ? "Every request from outside the team waits in Review until an admin approves it."
            : "Requests from outside the team go public on their own, except the ones that look like spam."
        }
        hintId="approval-hint"
        htmlFor="require-approval"
        label="Approve requests first"
      >
        <Switch
          aria-describedby="approval-hint"
          checked={values.requireApproval}
          disabled={isReadOnly}
          id="require-approval"
          onCheckedChange={(requireApproval) => onEdit({ requireApproval })}
        />
      </OptionRow>
      {choices.length > 1 ? (
        <OptionRow
          hint="The stage a request has before anyone moves it."
          label="New requests start in"
        >
          {isReadOnly ? (
            <Text tone="muted">{current}</Text>
          ) : (
            <TextMenu
              label="New requests start in"
              onValueChange={(defaultStatus) => onEdit({ defaultStatus })}
              options={choices}
              value={values.defaultStatus}
            />
          )}
        </OptionRow>
      ) : null}
      <OptionRow
        hint={
          <span className="flex flex-wrap gap-x-5 gap-y-1.5 pt-1">
            {orderStages(stages).map((stage) => (
              <StageGlyph
                key={stage._id}
                label={stage.name}
                size="sm"
                status={stage.semanticStatus}
              />
            ))}
          </span>
        }
        label="Stages"
      >
        <ArrowLink href={roadmapHref}>Edit on the roadmap</ArrowLink>
      </OptionRow>
    </>
  );
}
