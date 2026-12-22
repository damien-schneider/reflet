"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@ctrl-ui/react/ui/collapsible";
import { Field, FieldError, FieldLabel } from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
} from "@ctrl-ui/react/ui/number-field";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { CaretDown } from "@phosphor-icons/react";
import { MAX_WIDGET_Z_INDEX } from "@reflet/backend/convex/shared/constants";
import { CHAT_DEFAULTS } from "@reflet/backend/convex/widget/defaults";
import { TextMenu } from "@/components/list/text-menu";
import { ColorField } from "@/components/ui/color-field";
import { OptionRow } from "@/features/project/components/option-row";
import { POSITIONS } from "@/features/widget-settings/lib/widget-fields";
import type { ChatValues } from "@/features/widget-settings/lib/widget-values";

const MIN_Z_INDEX = 1;

interface ChatOptionsProps {
  chat: ChatValues;
  onEdit: (edits: Partial<ChatValues>) => void;
}

function WordFields({ chat, onEdit }: ChatOptionsProps) {
  const isMissing = !chat.welcomeMessage.trim();
  return (
    <div className="flex flex-col gap-4 pb-2">
      <Field invalid={isMissing}>
        <FieldLabel htmlFor="chat-greeting">Greeting</FieldLabel>
        <Input
          id="chat-greeting"
          onChange={(event) => onEdit({ welcomeMessage: event.target.value })}
          placeholder={CHAT_DEFAULTS.welcomeMessage}
          value={chat.welcomeMessage}
        />
        {isMissing ? (
          <FieldError match>Write a greeting to save this chat.</FieldError>
        ) : null}
      </Field>
      <Field>
        <FieldLabel htmlFor="chat-subtitle">Line under it</FieldLabel>
        <Input
          id="chat-subtitle"
          onChange={(event) => onEdit({ greetingMessage: event.target.value })}
          placeholder="When people can expect an answer"
          value={chat.greetingMessage}
        />
      </Field>
    </div>
  );
}

function AdvancedFields({ chat, onEdit }: ChatOptionsProps) {
  return (
    <Collapsible className="flex flex-col items-start">
      <CollapsibleTrigger
        render={
          <Button
            className="group w-fit [--cui-button-padding-inline:0px]"
            variant="quiet"
          />
        }
      >
        Advanced
        <CaretDown
          aria-hidden="true"
          className="group-data-panel-open:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="w-full">
        <OptionRow
          hint="Raise it if the chat hides behind your page."
          htmlFor="chat-z-index"
          label="Z-index"
        >
          <NumberField
            format={{ useGrouping: false }}
            id="chat-z-index"
            max={MAX_WIDGET_Z_INDEX}
            min={MIN_Z_INDEX}
            onValueChange={(zIndex) =>
              onEdit({ zIndex: zIndex ?? MIN_Z_INDEX })
            }
            value={chat.zIndex}
          >
            <NumberFieldGroup>
              <NumberFieldInput className="w-24" />
            </NumberFieldGroup>
          </NumberField>
        </OptionRow>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** What a live chat says and how it shows up. */
export function ChatOptions({ chat, onEdit }: ChatOptionsProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <WordFields chat={chat} onEdit={onEdit} />
      <OptionRow htmlFor="chat-color" label="Color">
        <ColorField
          id="chat-color"
          label="Chat color"
          onValueChange={(primaryColor) => onEdit({ primaryColor })}
          value={chat.primaryColor}
        />
      </OptionRow>
      <OptionRow label="Position">
        <TextMenu
          label="Position"
          onValueChange={(position) => onEdit({ position })}
          options={POSITIONS}
          value={chat.position}
        />
      </OptionRow>
      <OptionRow
        hint={
          chat.showLauncher
            ? undefined
            : "Open it from your own button with window.__refletWidgetInstance.open()."
        }
        htmlFor="chat-bubble"
        label="Show the chat bubble"
      >
        <Switch
          checked={chat.showLauncher}
          id="chat-bubble"
          onCheckedChange={(showLauncher) => onEdit({ showLauncher })}
        />
      </OptionRow>
      <OptionRow htmlFor="chat-auto-open" label="Open when the page loads">
        <Switch
          checked={chat.autoOpen}
          id="chat-auto-open"
          onCheckedChange={(autoOpen) => onEdit({ autoOpen })}
        />
      </OptionRow>
      <AdvancedFields chat={chat} onEdit={onEdit} />
    </div>
  );
}
