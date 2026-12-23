"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { useAtom } from "jotai";
import type { ReactNode } from "react";
import type { DocsTopic } from "@/store/docs-choices";
import { docsChoiceAtom } from "@/store/docs-choices";

export interface CodeOption {
  content: ReactNode;
  label: string;
  value: string;
}

interface CodeChoiceProps {
  /** The question the options answer, e.g. "What is your app built with?" */
  legend: string;
  options: readonly CodeOption[];
  topic: DocsTopic;
}

/**
 * The same step for several stacks. Picking one changes every page and is
 * remembered. All of them are in the HTML, for people and agents who read it
 * without JavaScript.
 */
export function CodeChoice({ legend, options, topic }: CodeChoiceProps) {
  const [choices, choose] = useAtom(docsChoiceAtom);
  const chosen =
    options.find(({ value }) => value === choices[topic]) ?? options[0];

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <fieldset className="-ms-2 flex flex-wrap" data-copy="skip">
        <legend className="sr-only">{legend}</legend>
        {options.map(({ label, value }) => (
          <Button
            active={value === chosen?.value}
            aria-pressed={value === chosen?.value}
            key={value}
            onClick={() => choose({ topic, value })}
            variant="quiet"
          >
            {label}
          </Button>
        ))}
      </fieldset>
      {options.map(({ content, value }) => (
        <div hidden={value !== chosen?.value} key={value}>
          {content}
        </div>
      ))}
    </div>
  );
}
