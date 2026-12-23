"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Plus } from "@phosphor-icons/react";
import { useId, useState } from "react";
import { SortableList } from "@/components/list/rows/sortable-list";
import { ChoiceRow } from "@/features/surveys/components/editor/fields/question/choice-row";
import { SwitchField } from "@/features/surveys/components/editor/fields/switch-field";
import { nextChoiceName } from "@/features/surveys/lib/flow/editing/choices";

interface ChoicesEditorProps {
  allowOther: boolean;
  choices: readonly string[];
  onAllowOtherChange: (allowOther: boolean) => void;
  onChoicesChange: (choices: string[], renamed?: Renamed) => void;
}

interface Renamed {
  from: string;
  to: string;
}

interface ChoiceItem {
  choice: string;
  id: string;
  name: string;
}

/**
 * Options carry no id of their own. Keys that move with them keep the cursor in
 * the right field while an option is renamed, moved or removed.
 */
function useChoiceItems({
  choices,
  onChoicesChange,
}: Pick<ChoicesEditorProps, "choices" | "onChoicesChange">) {
  const [keys, setKeys] = useState<readonly string[]>(() =>
    choices.map(() => crypto.randomUUID())
  );
  const [newKey, setNewKey] = useState<string | null>(null);
  const items = choices.map(
    (choice, index): ChoiceItem => ({
      choice,
      id: keys[index] ?? `late-${index}`,
      name: choice.trim() || `Option ${index + 1}`,
    })
  );

  const replace = (next: readonly ChoiceItem[], renamed?: Renamed) => {
    setKeys(next.map(({ id }) => id));
    onChoicesChange(
      next.map(({ choice }) => choice),
      renamed
    );
  };
  const itemsOf = (added: readonly string[]) =>
    added.map((choice) => ({ choice, id: crypto.randomUUID(), name: choice }));

  /** `edited` is the option being typed in, not saved yet. */
  const add = (edited?: { index: number; text: string }) => {
    const current = items.map((item, index) =>
      index === edited?.index ? { ...item, choice: edited.text } : item
    );
    const from = edited ? choices[edited.index] : undefined;
    const [item] = itemsOf([nextChoiceName(choices)]);
    if (item) {
      setNewKey(item.id);
      replace(
        [...current, item],
        edited && from !== undefined && from !== edited.text
          ? { from, to: edited.text }
          : undefined
      );
    }
  };
  /** The list lands where it was pasted, and skips what is already there. */
  const paste = (index: number, pasted: readonly string[]) => {
    const kept = items.filter((_, position) => position !== index);
    const fresh = pasted.filter(
      (choice) => !kept.some((item) => item.choice === choice)
    );
    replace([...kept.slice(0, index), ...itemsOf(fresh), ...kept.slice(index)]);
  };

  return { add, items, newKey, paste, replace };
}

export function ChoicesEditor({
  allowOther,
  choices,
  onAllowOtherChange,
  onChoicesChange,
}: ChoicesEditorProps) {
  const headingId = useId();
  const { add, items, newKey, paste, replace } = useChoiceItems({
    choices,
    onChoicesChange,
  });

  const rename = (index: number, to: string) => {
    const from = choices[index];
    if (from !== undefined) {
      onChoicesChange(
        choices.map((choice, position) => (position === index ? to : choice)),
        { from, to }
      );
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby={headingId} className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <Text as="p" id={headingId} size="label" weight="medium">
            Options
          </Text>
          <Text as="span" size="caption" tone="muted">
            Paste a list to add them all
          </Text>
        </div>
        <SortableList
          handleClassName="start-0 top-2.5"
          items={items}
          noun="option"
          onReorder={(ids) =>
            replace(ids.flatMap((id) => items.filter((item) => item.id === id)))
          }
          renderItem={(item) => {
            const index = items.indexOf(item);
            return (
              <ChoiceRow
                choice={item.choice}
                isNew={item.id === newKey}
                number={index + 1}
                onEnter={(text) => add({ index, text })}
                onPasteList={(pasted) => paste(index, pasted)}
                onRemove={() =>
                  replace(items.filter(({ id }) => id !== item.id))
                }
                onRename={(text) => rename(index, text)}
              />
            );
          }}
          spacing="snug"
        />
        <Button
          className="ms-3 self-start"
          onClick={() => add()}
          variant="quiet"
        >
          <Plus aria-hidden="true" />
          Add an option
        </Button>
      </section>
      <SwitchField
        checked={allowOther}
        label="Let people type their own answer"
        onCheckedChange={onAllowOtherChange}
      />
    </div>
  );
}
