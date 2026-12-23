import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import {
  CheckboxGroup,
  CheckboxGroupItem,
} from "@ctrl-ui/react/ui/checkbox-group";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Text } from "@ctrl-ui/react/ui/typography";
import { TextMenu } from "@/components/list/text-menu";
import type { GeneralFieldProps } from "@/features/project/components/general/general-field-props";
import { OptionRow } from "@/features/project/components/option-row";
import type { StaleAction } from "@/features/project/lib/general-values";
import { KEEPABLE_STATUSES } from "@/features/project/lib/general-values";
import { stageLabel } from "@/lib/stage";

const ACTIONS: readonly { label: string; value: StaleAction }[] = [
  { label: "Close it", value: "close" },
  { label: "Move it to the trash", value: "archive" },
];

const ACTION_HINT: Record<StaleAction, string> = {
  archive: "The trash is emptied after 30 days.",
  close: "It moves to Closed. You can open it again.",
};

function QuietDays({ errors, isReadOnly, onEdit, values }: GeneralFieldProps) {
  return (
    <OptionRow
      error={errors.staleDays}
      hint="Counted from the last change to the request."
      hintId="stale-days-hint"
      htmlFor="stale-days"
      label="After"
    >
      <InputGroup className="w-32" size="sm">
        <Input
          aria-describedby="stale-days-hint"
          aria-invalid={errors.staleDays ? true : undefined}
          id="stale-days"
          inputMode="numeric"
          onChange={(event) => onEdit({ staleDays: event.target.value.trim() })}
          readOnly={isReadOnly}
          value={values.staleDays}
        />
        <InputGroupAddon>days</InputGroupAddon>
      </InputGroup>
    </OptionRow>
  );
}

function QuietExceptions({ isReadOnly, onEdit, values }: GeneralFieldProps) {
  return (
    <div className="flex flex-col gap-1.5 py-1">
      <Text id="stale-keeps-label" weight="medium">
        Leave these alone
      </Text>
      <CheckboxGroup
        aria-labelledby="stale-keeps-label"
        className="flex flex-row flex-wrap gap-x-4 gap-y-1"
        disabled={isReadOnly}
        onValueChange={(checked) =>
          onEdit({
            staleKeeps: KEEPABLE_STATUSES.filter((status) =>
              checked.includes(status)
            ),
          })
        }
        value={values.staleKeeps}
      >
        {KEEPABLE_STATUSES.map((status) => (
          <CheckboxGroupItem htmlFor={`stale-keep-${status}`} key={status}>
            <Checkbox id={`stale-keep-${status}`} value={status} />
            <Text>{stageLabel(status)}</Text>
          </CheckboxGroupItem>
        ))}
      </CheckboxGroup>
    </div>
  );
}

export function QuietRequestFields(props: GeneralFieldProps) {
  const { isReadOnly, onEdit, values } = props;
  const action = ACTIONS.find(({ value }) => value === values.staleAction);

  return (
    <>
      <OptionRow
        hint="Once a day, Reflet looks for requests nobody has touched in a while."
        hintId="stale-enabled-hint"
        htmlFor="stale-enabled"
        label="Clean up quiet requests"
      >
        <Switch
          aria-describedby="stale-enabled-hint"
          checked={values.staleEnabled}
          disabled={isReadOnly}
          id="stale-enabled"
          onCheckedChange={(staleEnabled) => onEdit({ staleEnabled })}
        />
      </OptionRow>
      {values.staleEnabled ? (
        <>
          <QuietDays {...props} />
          <OptionRow hint={ACTION_HINT[values.staleAction]} label="Then">
            {isReadOnly ? (
              <Text tone="muted">{action?.label}</Text>
            ) : (
              <TextMenu
                label="Then"
                onValueChange={(staleAction) => onEdit({ staleAction })}
                options={ACTIONS}
                value={values.staleAction}
              />
            )}
          </OptionRow>
          <QuietExceptions {...props} />
        </>
      ) : null}
    </>
  );
}
