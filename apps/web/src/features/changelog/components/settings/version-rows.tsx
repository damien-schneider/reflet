"use client";

import { Input } from "@ctrl-ui/react/ui/input";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useId } from "react";
import { TextMenu } from "@/components/list/text-menu";
import { SwitchRow } from "@/features/changelog/components/settings/switch-row";
import type { ChangelogSettings } from "@/features/changelog/hooks/settings/use-changelog-settings";
import { numberingOf } from "@/features/changelog/lib/editor/versions";
import { usualSteps } from "@/features/changelog/lib/settings/usual-step";
import { OptionRow } from "@/features/project/components/option-row";
import { useProjectContext } from "@/features/project/components/project-context";

const USUAL_LABEL = "The next release usually has";

interface VersionRowsProps {
  onChange: (changes: ChangelogSettings) => void;
  settings: ChangelogSettings | undefined;
}

interface PrefixRowProps {
  isReadOnly: boolean;
  onChange: (prefix: string) => void;
  prefix: string;
}

function PrefixRow({ isReadOnly, onChange, prefix }: PrefixRowProps) {
  const id = useId();
  return (
    <OptionRow
      hint="Leave it empty for a plain number."
      hintId={`${id}-hint`}
      htmlFor={id}
      label="Before the number"
    >
      <Input
        aria-describedby={`${id}-hint`}
        autoCapitalize="none"
        autoComplete="off"
        className="w-20"
        defaultValue={prefix}
        id={id}
        // A new default only shows in a field that starts over.
        key={prefix}
        maxLength={12}
        onBlur={(event) => {
          const next = event.target.value.trim();
          if (next !== prefix) {
            onChange(next);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur();
          }
        }}
        placeholder="None"
        readOnly={isReadOnly}
      />
    </OptionRow>
  );
}

/** Whether Reflet counts, how far it counts, and what goes before the number. */
export function VersionRows({ onChange, settings }: VersionRowsProps) {
  const { isAdmin, organizationId } = useProjectContext();
  const versions = useQuery(api.changelog.queries.getNextVersion, {
    organizationId,
  });
  const { prefix, steps } = numberingOf(versions, settings?.versionPrefix);
  const isCounting = settings?.autoVersioning !== false;

  return (
    <>
      <SwitchRow
        hint="A new release starts with it. You can always write another one."
        isOn={isCounting}
        label="Suggest the next version"
        onChange={(autoVersioning) => onChange({ autoVersioning })}
      />
      {isCounting ? (
        <>
          <OptionRow label={USUAL_LABEL}>
            <TextMenu
              disabled={!isAdmin}
              label={USUAL_LABEL}
              onValueChange={(versionIncrement) =>
                onChange({ versionIncrement })
              }
              options={usualSteps(steps)}
              value={settings?.versionIncrement ?? "patch"}
            />
          </OptionRow>
          <PrefixRow
            isReadOnly={!isAdmin}
            onChange={(versionPrefix) => onChange({ versionPrefix })}
            prefix={prefix}
          />
        </>
      ) : null}
    </>
  );
}
