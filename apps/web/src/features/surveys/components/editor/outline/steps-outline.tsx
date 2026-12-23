"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Text } from "@ctrl-ui/react/ui/typography";
import { Flag, MagnifyingGlass, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { ScrollPane } from "@/components/page/pane/scroll-pane";
import { AddStepPopover } from "@/features/surveys/components/editor/add-step/add-step-popover";
import { OutlineRow } from "@/features/surveys/components/editor/outline/outline-row";
import { QuestionRows } from "@/features/surveys/components/editor/outline/question-rows";
import {
  newEnding,
  useSaveEndings,
} from "@/features/surveys/hooks/editor/steps/use-save-endings";
import { useSelectStep } from "@/features/surveys/hooks/editor/use-step-selection";
import {
  endingNodeId,
  START_NODE_ID,
} from "@/features/surveys/lib/flow/map/connections";
import {
  endingName,
  reachableInsertAnchor,
} from "@/features/surveys/lib/flow/map/elements";
import type { FlowModel } from "@/features/surveys/lib/flow/model";
import type { FlowStepRef } from "@/store/surveys";

const STEPS_BEFORE_SEARCH = 8;

interface StepsOutlineProps {
  /** Start has settings somebody changed and did not save. */
  hasUnsavedSettings: boolean;
  model: FlowModel;
  selection: FlowStepRef | null;
}

function SearchField({
  onChange,
  value,
}: {
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <MagnifyingGlass aria-hidden="true" className="size-3.5" />
      </InputGroupAddon>
      <Input
        aria-label="Search steps"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onChange("");
          }
        }}
        placeholder="Search steps"
        value={value}
      />
    </InputGroup>
  );
}

function AddButtons({
  model,
  selection,
}: Pick<StepsOutlineProps, "model" | "selection">) {
  const saveEndings = useSaveEndings(model.survey._id);
  const selectStep = useSelectStep();

  const addEnding = async () => {
    const ending = newEnding();
    if (await saveEndings([...model.endings, ending])) {
      selectStep({ endingId: ending.id, kind: "ending" }, { reveal: true });
    }
  };

  return (
    <div className="flex flex-col items-start gap-1 px-5 pt-3">
      <AddStepPopover
        anchor={reachableInsertAnchor(model, selection)}
        survey={model.survey}
        trigger={
          <Button variant="surface">
            <Plus aria-hidden="true" />
            Add a question
          </Button>
        }
      />
      <Button onClick={addEnding} variant="ghost">
        <Flag aria-hidden="true" />
        Add an ending
      </Button>
    </div>
  );
}

const footWords = ({ canEdit, status }: FlowModel["survey"]): string => {
  if (!canEdit) {
    return "Read only. Ask an admin to change this survey.";
  }
  return status === "active"
    ? "Questions save as you type, and are live right away."
    : "Questions save as you type.";
};

/** The survey as a list: the quickest way to a step, and to its new place. */
export function StepsOutline({
  hasUnsavedSettings,
  model,
  selection,
}: StepsOutlineProps) {
  const [search, setSearch] = useState("");
  const selectStep = useSelectStep();
  const filter = search.trim().toLowerCase();
  const hasMatch = model.questions.some(({ title }) =>
    title.toLowerCase().includes(filter)
  );

  return (
    <nav
      aria-label="Steps"
      className="flex min-h-0 flex-1 flex-col outline-none"
      data-steps=""
      tabIndex={-1}
    >
      {model.questions.length > STEPS_BEFORE_SEARCH ? (
        <div className="px-3 pt-3">
          <SearchField onChange={setSearch} value={search} />
        </div>
      ) : null}
      <ScrollPane
        contentClassName="px-2 pt-3 pb-4"
        footer={
          <div className="px-5 pb-5">
            <Text as="p" className="text-pretty" size="label" tone="muted">
              {footWords(model.survey)}
            </Text>
          </div>
        }
      >
        <OutlineRow
          badge="start"
          id={START_NODE_ID}
          isSelected={selection?.kind === "start"}
          label="Start"
          onSelect={() => selectStep({ kind: "start" }, { reveal: true })}
          trail={
            hasUnsavedSettings ? (
              <Text as="span" size="label" tone="muted">
                Not saved
              </Text>
            ) : null
          }
        />
        <QuestionRows filter={filter} model={model} selection={selection} />
        {filter && !hasMatch ? (
          <div className="px-5 py-2">
            <Text as="p" size="label" tone="muted">
              No step matches “{search.trim()}”.
            </Text>
          </div>
        ) : null}
        <ul aria-label="Endings" className="flex flex-col">
          {model.endings.map((ending) => (
            <li key={ending.id}>
              <OutlineRow
                badge="ending"
                id={endingNodeId(ending.id)}
                isSelected={
                  selection?.kind === "ending" &&
                  selection.endingId === ending.id
                }
                label={endingName(ending)}
                onSelect={() =>
                  selectStep(
                    { endingId: ending.id, kind: "ending" },
                    { reveal: true }
                  )
                }
              />
            </li>
          ))}
        </ul>
        {model.survey.canEdit ? (
          <AddButtons model={model} selection={selection} />
        ) : null}
      </ScrollPane>
    </nav>
  );
}
