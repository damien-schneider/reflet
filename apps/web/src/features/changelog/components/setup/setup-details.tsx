"use client";

import { Text } from "@ctrl-ui/react/ui/typography";
import { BranchRow } from "@/features/changelog/components/settings/branch-row";
import { SwitchRow } from "@/features/changelog/components/settings/switch-row";
import { VersionRows } from "@/features/changelog/components/settings/version-rows";
import type { ChangelogSettings } from "@/features/changelog/hooks/settings/use-changelog-settings";
import type { SetupPlan } from "@/features/changelog/lib/setup/setup-plan";

interface SetupDetailsProps {
  hasRepository: boolean;
  onBringsInChange: (bringsIn: boolean) => void;
  onSettingsChange: (changes: ChangelogSettings) => void;
  plan: SetupPlan;
}

/** The rows of the settings page, filled in for the start that was chosen. */
export function SetupDetails({
  hasRepository,
  onBringsInChange,
  onSettingsChange,
  plan: { bringsIn, settings, start },
}: SetupDetailsProps) {
  return (
    <div className="flex flex-col gap-4">
      {hasRepository ? (
        <>
          {start === "by_hand" ? null : (
            <BranchRow
              branch={settings.targetBranch}
              onChange={(targetBranch) => onSettingsChange({ targetBranch })}
            />
          )}
          <SwitchRow
            hint="With the same title, version and text."
            isOn={settings.pushToGithubOnPublish === true}
            label="Create a GitHub release when you publish"
            onChange={(pushToGithubOnPublish) =>
              onSettingsChange({ pushToGithubOnPublish })
            }
          />
          <SwitchRow
            hint="Each release you publish on GitHub becomes a release note."
            isOn={bringsIn}
            label="Bring in new releases"
            onChange={onBringsInChange}
          />
          {bringsIn ? (
            <SwitchRow
              hint="When this is off, they wait in your drafts until you have read them."
              isOn={settings.autoPublishImported !== false}
              label="Publish them right away"
              onChange={(autoPublishImported) =>
                onSettingsChange({ autoPublishImported })
              }
            />
          ) : null}
        </>
      ) : (
        <Text as="p" className="text-pretty" size="label" tone="muted">
          What goes to and from GitHub can be set once a repository is
          connected.
        </Text>
      )}
      <VersionRows onChange={onSettingsChange} settings={settings} />
    </div>
  );
}
