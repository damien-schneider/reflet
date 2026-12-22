"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { MAX_WIDGET_LABEL_LENGTH } from "@reflet/backend/convex/shared/constants";
import { TextMenu } from "@/components/list/text-menu";
import { OptionRow } from "@/features/project/components/option-row";
import { InstallLink } from "@/features/widget-settings/components/options/install-link";
import type { WidgetFieldsProps } from "@/features/widget-settings/lib/widget-fields";
import { POSITIONS } from "@/features/widget-settings/lib/widget-fields";

const LAUNCHERS = [
  { label: "Icon and text", value: "icon_text" },
  { label: "Icon", value: "icon" },
  { label: "Text", value: "text" },
  { label: "No button", value: "hidden" },
] as const;

const POSTERS = [
  { label: "Everyone", value: "everyone" },
  { label: "Signed in users", value: "signed" },
] as const;

/** Where the feedback widget sits, what its button says and who may use it. */
export function FeedbackOptions({
  isReadOnly,
  onEdit,
  values,
}: WidgetFieldsProps) {
  const hasLabel =
    values.launcher === "icon_text" || values.launcher === "text";
  return (
    <div className="flex flex-col gap-1.5">
      <OptionRow label="Position">
        <TextMenu
          disabled={isReadOnly}
          label="Position"
          onValueChange={(position) => onEdit({ position })}
          options={POSITIONS}
          value={values.position}
        />
      </OptionRow>
      <OptionRow
        hint={
          values.launcher === "hidden"
            ? "Open the widget from a button of your own."
            : undefined
        }
        label="Launcher"
      >
        <TextMenu
          disabled={isReadOnly}
          label="Launcher"
          onValueChange={(launcher) => onEdit({ launcher })}
          options={LAUNCHERS}
          value={values.launcher}
        />
      </OptionRow>
      {hasLabel ? (
        <OptionRow htmlFor="launcher-label" label="Label">
          <Input
            className="w-44"
            disabled={isReadOnly}
            id="launcher-label"
            maxLength={MAX_WIDGET_LABEL_LENGTH}
            onChange={(event) => onEdit({ label: event.target.value })}
            placeholder="Feedback"
            value={values.label}
          />
        </OptionRow>
      ) : null}
      <OptionRow
        hint={
          values.whoCanPost === "signed"
            ? "Your server says who they are. The setup is on the Install page."
            : undefined
        }
        label="Who can post"
      >
        <TextMenu
          disabled={isReadOnly}
          label="Who can post"
          onValueChange={(whoCanPost) => onEdit({ whoCanPost })}
          options={POSTERS}
          value={values.whoCanPost}
        />
      </OptionRow>
      <OptionRow htmlFor="allow-screenshots" label="Allow screenshots">
        <Switch
          checked={values.allowScreenshots}
          disabled={isReadOnly}
          id="allow-screenshots"
          onCheckedChange={(allowScreenshots) => onEdit({ allowScreenshots })}
        />
      </OptionRow>
      <InstallLink />
    </div>
  );
}
