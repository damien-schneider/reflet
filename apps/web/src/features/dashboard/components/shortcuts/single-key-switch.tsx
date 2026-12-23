"use client";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { useAtom } from "jotai";
import { useId } from "react";
import { singleKeysAtom } from "@/store/page-shortcuts";

/** A spoken word is a row of letters, so letters alone can be turned off. */
export function SingleKeySwitch({ modifier }: { modifier: string }) {
  const id = useId();
  const [isOn, setIsOn] = useAtom(singleKeysAtom);
  return (
    <Field className="flex-row items-center justify-between gap-6">
      <FieldContent>
        <FieldLabel htmlFor={id}>Single-key shortcuts</FieldLabel>
        <FieldDescription>
          {isOn
            ? "Turn them off if you speak to your computer, or press keys by accident."
            : `Letters do nothing alone now. ${modifier} K still opens search.`}
        </FieldDescription>
      </FieldContent>
      <Switch checked={isOn} id={id} onCheckedChange={setIsOn} />
    </Field>
  );
}
