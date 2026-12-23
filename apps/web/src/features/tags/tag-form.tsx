"use client";

import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@ctrl-ui/react/ui/field";
import { Input } from "@ctrl-ui/react/ui/input";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { CheckIcon } from "@phosphor-icons/react";
import { TAG_COLORS } from "@reflet/backend/convex/feedback/tag_colors";
import { useId } from "react";
import { EmojiPicker } from "@/components/ui/emoji-picker";
import { MAX_TAG_NAME } from "@/features/tags/tag-draft";
import type { TagForm } from "@/features/tags/use-tag-form";
import { getTagSwatchClass, TAG_COLOR_LABELS } from "@/lib/tag-colors";
import { takeFocus } from "@/lib/take-focus";

interface TagFieldProps {
  form: TagForm;
}

function NameField({ form }: TagFieldProps) {
  const id = useId();
  return (
    <Field invalid={form.problem !== null}>
      <FieldLabel htmlFor={id}>Name</FieldLabel>
      <div className="flex w-full items-center gap-2">
        <EmojiPicker
          onChange={(icon) => form.change({ icon })}
          value={form.draft.icon ?? undefined}
        />
        <Input
          autoComplete="off"
          className="min-w-0 flex-1"
          id={id}
          maxLength={MAX_TAG_NAME}
          onChange={(event) => form.change({ name: event.target.value })}
          placeholder="Bug"
          ref={takeFocus}
          size="sm"
          value={form.draft.name}
        />
      </div>
      {form.problem ? <FieldError match>{form.problem}</FieldError> : null}
    </Field>
  );
}

function ColorField({ form }: TagFieldProps) {
  return (
    <FieldSet>
      <FieldLegend>Color</FieldLegend>
      <div className="-ms-1 flex flex-wrap">
        {TAG_COLORS.map((color) => {
          const isChosen = form.draft.color === color;
          return (
            <Button
              aria-label={TAG_COLOR_LABELS[color]}
              aria-pressed={isChosen}
              iconOnly
              key={color}
              onClick={() => form.change({ color })}
              size="sm"
              title={TAG_COLOR_LABELS[color]}
              variant="ghost"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-4.5 items-center justify-center rounded-full border",
                  getTagSwatchClass(color)
                )}
              >
                {isChosen ? (
                  <CheckIcon className="text-background size-3" weight="bold" />
                ) : null}
              </span>
            </Button>
          );
        })}
      </div>
    </FieldSet>
  );
}

function MeaningField({ form }: TagFieldProps) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>What belongs here</FieldLabel>
      <Textarea
        id={id}
        onChange={(event) => form.change({ description: event.target.value })}
        placeholder="Something that worked before and doesn’t now."
        rows={2}
        value={form.draft.description}
      />
      <FieldDescription>
        Reflet reads this when it sorts new requests.
      </FieldDescription>
    </Field>
  );
}

function AudienceField({ form }: TagFieldProps) {
  const id = useId();
  return (
    <Field className="flex-row items-center justify-between gap-6">
      <FieldContent>
        <FieldLabel htmlFor={id}>Customers can see it</FieldLabel>
        <FieldDescription>
          Shown on your portal, next to the requests that carry it.
        </FieldDescription>
      </FieldContent>
      <Switch
        checked={form.draft.isPublic}
        id={id}
        onCheckedChange={(isPublic) => form.change({ isPublic })}
      />
    </Field>
  );
}

export function TagFields({ form }: TagFieldProps) {
  return (
    <div className="flex flex-col gap-5">
      <NameField form={form} />
      <ColorField form={form} />
      <MeaningField form={form} />
      <AudienceField form={form} />
    </div>
  );
}
