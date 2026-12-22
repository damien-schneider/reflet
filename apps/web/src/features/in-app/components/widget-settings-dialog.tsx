"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerHue,
  ColorPickerInput,
  ColorPickerTrigger,
} from "@ctrl-ui/react/ui/color-picker";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Label } from "@ctrl-ui/react/ui/label";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@ctrl-ui/react/ui/number-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { toast } from "@ctrl-ui/react/ui/toast";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Minus, Plus } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_WIDGET_Z_INDEX } from "@reflet/backend/convex/shared/constants";
import { useMutation } from "convex/react";
import type { FormEvent } from "react";
import { useState } from "react";
import { DEFAULT_PRIMARY_COLOR } from "@/lib/branding";

type WidgetWithSettings = Doc<"widgets"> & {
  settings: Doc<"widgetSettings"> | null;
};

interface WidgetSettingsDialogProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  widget: WidgetWithSettings;
}

type ChatSettingsDraft = Pick<
  Doc<"widgetSettings">,
  | "autoOpen"
  | "position"
  | "primaryColor"
  | "showLauncher"
  | "welcomeMessage"
  | "zIndex"
> & { greetingMessage: string };

interface DraftFieldsProps {
  disabled: boolean;
  draft: ChatSettingsDraft;
  update: (changes: Partial<ChatSettingsDraft>) => void;
}

const FORM_ID = "chat-settings-form";
const MIN_Z_INDEX = 1;
const DEFAULT_WELCOME_MESSAGE = "Hi there! How can we help you?";

function draftFromSettings(
  settings: Doc<"widgetSettings"> | null
): ChatSettingsDraft {
  return {
    autoOpen: settings?.autoOpen ?? false,
    greetingMessage: settings?.greetingMessage ?? "",
    position: settings?.position ?? "bottom-right",
    primaryColor: settings?.primaryColor ?? DEFAULT_PRIMARY_COLOR,
    showLauncher: settings?.showLauncher ?? true,
    welcomeMessage: settings?.welcomeMessage ?? DEFAULT_WELCOME_MESSAGE,
    zIndex: settings?.zIndex ?? 9999,
  };
}

function AppearanceFields({ disabled, draft, update }: DraftFieldsProps) {
  return (
    <>
      <Field>
        <FieldLabel htmlFor="primary-color">Primary color</FieldLabel>
        <ColorPicker
          disabled={disabled}
          format="hex"
          onValueChange={(primaryColor) => update({ primaryColor })}
          value={draft.primaryColor}
        >
          <div className="flex items-center gap-2">
            <ColorPickerTrigger aria-label="Pick the widget primary color" />
            <ColorPickerInput
              aria-label="Primary color"
              className="flex-1"
              id="primary-color"
            />
          </div>
          <ColorPickerContent>
            <ColorPickerArea />
            <ColorPickerHue />
          </ColorPickerContent>
        </ColorPicker>
        <FieldDescription>
          Used for the chat bubble and header.
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor="position">Position</FieldLabel>
        <Select
          disabled={disabled}
          onValueChange={(position) => {
            if (position === "bottom-right" || position === "bottom-left") {
              update({ position });
            }
          }}
          value={draft.position}
        >
          <SelectTrigger className="w-full" id="position">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bottom-right">Bottom right</SelectItem>
            <SelectItem value="bottom-left">Bottom left</SelectItem>
          </SelectContent>
        </Select>
      </Field>
    </>
  );
}

function CopyFields({ disabled, draft, update }: DraftFieldsProps) {
  return (
    <>
      <Field>
        <FieldLabel htmlFor="welcome-message">Welcome message</FieldLabel>
        <Input
          disabled={disabled}
          id="welcome-message"
          onChange={(event) => update({ welcomeMessage: event.target.value })}
          placeholder={DEFAULT_WELCOME_MESSAGE}
          required
          value={draft.welcomeMessage}
        />
        <FieldDescription>
          The greeting shown at the top of the chat window.
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor="greeting-message">Subtitle (optional)</FieldLabel>
        <Input
          disabled={disabled}
          id="greeting-message"
          onChange={(event) => update({ greetingMessage: event.target.value })}
          placeholder="We typically reply within a few hours"
          value={draft.greetingMessage}
        />
        <FieldDescription>Shown below the welcome message.</FieldDescription>
      </Field>
    </>
  );
}

type SwitchSetting = "autoOpen" | "showLauncher";

const SWITCH_IDS = {
  autoOpen: "auto-open",
  showLauncher: "show-launcher",
} as const satisfies Record<SwitchSetting, string>;

function launchHint(draft: ChatSettingsDraft, setting: SwitchSetting): string {
  if (setting === "autoOpen") {
    return "Open the chat as soon as the page loads.";
  }
  return draft.showLauncher
    ? "Display the chat bubble on the page."
    : "Open the chat from your own button with window.__refletWidgetInstance.open().";
}

function SwitchRow({
  fields: { disabled, draft, update },
  label,
  setting,
}: {
  fields: DraftFieldsProps;
  label: string;
  setting: SwitchSetting;
}) {
  const id = SWITCH_IDS[setting];
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <Text as="p" id={`${id}-hint`} size="caption" tone="muted">
          {launchHint(draft, setting)}
        </Text>
      </div>
      <Switch
        aria-describedby={`${id}-hint`}
        checked={draft[setting]}
        disabled={disabled}
        id={id}
        onCheckedChange={(checked) =>
          update(
            setting === "autoOpen"
              ? { autoOpen: checked }
              : { showLauncher: checked }
          )
        }
      />
    </div>
  );
}

function BehaviorFields(fields: DraftFieldsProps) {
  const { disabled, draft, update } = fields;
  return (
    <>
      <Field>
        <FieldLabel htmlFor="z-index">Z-index</FieldLabel>
        <NumberField
          disabled={disabled}
          format={{ useGrouping: false }}
          id="z-index"
          max={MAX_WIDGET_Z_INDEX}
          min={MIN_Z_INDEX}
          onValueChange={(next) => update({ zIndex: next ?? MIN_Z_INDEX })}
          value={draft.zIndex}
        >
          <NumberFieldGroup>
            <NumberFieldDecrement aria-label="Decrease z-index">
              <Minus aria-hidden />
            </NumberFieldDecrement>
            <NumberFieldInput />
            <NumberFieldIncrement aria-label="Increase z-index">
              <Plus aria-hidden />
            </NumberFieldIncrement>
          </NumberFieldGroup>
        </NumberField>
        <FieldDescription>
          Raise it if the chat appears behind other elements on your site.
        </FieldDescription>
      </Field>

      <SwitchRow fields={fields} label="Show launcher" setting="showLauncher" />
      <SwitchRow
        fields={fields}
        label="Open automatically"
        setting="autoOpen"
      />
    </>
  );
}

function ChatSettingsForm({
  onDone,
  widget,
}: {
  onDone: () => void;
  widget: WidgetWithSettings;
}) {
  const updateSettings = useMutation(api.widget.admin_settings.updateSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [draft, setDraft] = useState(() => draftFromSettings(widget.settings));
  const update = (changes: Partial<ChatSettingsDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const canSave = !isSaving && draft.welcomeMessage.trim() !== "";

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      await updateSettings({ ...draft, widgetId: widget._id });
      toast.success("Chat settings saved");
      onDone();
    } catch {
      toast.error("Couldn’t save settings. Try again.");
    }
    setIsSaving(false);
  };

  const fieldsProps = { disabled: isSaving, draft, update };
  return (
    <>
      <DialogHeader>
        <DialogTitle>Chat settings</DialogTitle>
        <DialogDescription>
          Customize how {widget.name} looks and behaves on your site.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <form className="contents" id={FORM_ID} onSubmit={handleSave}>
          <AppearanceFields {...fieldsProps} />
          <CopyFields {...fieldsProps} />
          <BehaviorFields {...fieldsProps} />
        </form>
      </DialogBody>
      <DialogFooter>
        <Button disabled={isSaving} onClick={onDone} variant="surface">
          Cancel
        </Button>
        <Button
          disabled={!canSave}
          form={FORM_ID}
          tone="primary"
          type="submit"
          variant="solid"
        >
          {isSaving ? "Saving…" : "Save changes"}
        </Button>
      </DialogFooter>
    </>
  );
}

export function WidgetSettingsDialog({
  widget,
  open,
  onOpenChange,
}: WidgetSettingsDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        {/* Mounted per opening, so every open starts from the saved settings. */}
        <ChatSettingsForm onDone={() => onOpenChange(false)} widget={widget} />
      </DialogContent>
    </Dialog>
  );
}
