"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { ArrowLink } from "@/components/list/arrow-link";
import { ReadOnlyNotice } from "@/components/state/read-only-notice";
import { BackfillDialog } from "@/features/changelog/components/backfill/backfill-dialog";
import { BackfillStatus } from "@/features/changelog/components/backfill/backfill-status";
import { ChangelogSubpage } from "@/features/changelog/components/releases/changelog-subpage";
import { GithubSection } from "@/features/changelog/components/settings/github-section";
import { VersionRows } from "@/features/changelog/components/settings/version-rows";
import { ReleaseSetup } from "@/features/changelog/components/setup/release-setup";
import { useChangelogSettings } from "@/features/changelog/hooks/settings/use-changelog-settings";
import { useSetupSheet } from "@/features/changelog/hooks/settings/use-setup-sheet";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";
import { PAGE_NAMES } from "@/features/dashboard/lib/navigation/page-names";
import { OptionRow } from "@/features/project/components/option-row";
import { useProjectContext } from "@/features/project/components/project-context";
import { SettingsSection } from "@/features/project/components/settings-page";

/** Only once there is a repository to read. */
function PastReleases() {
  const { organizationId } = useProjectContext();
  const connection = useQuery(api.integrations.github.queries.getConnection, {
    organizationId,
  });
  const repository = connection?.repositoryFullName;
  if (!repository) {
    return null;
  }
  return (
    <SettingsSection
      description="From before you used Reflet."
      layout="beside"
      title="Past releases"
    >
      <BackfillStatus organizationId={organizationId} />
      <OptionRow
        hint={`Reflet reads the history of ${repository} and writes a draft for each release. You review them before anyone sees them.`}
        label="Bring in past releases"
      >
        <BackfillDialog organizationId={organizationId} repository={repository}>
          <Button variant="surface">Bring in</Button>
        </BackfillDialog>
      </OptionRow>
    </SettingsSection>
  );
}

function AfterPublishing() {
  const { isAdmin, orgSlug } = useProjectContext();
  const links = changelogLinks(orgSlug);
  return (
    <SettingsSection
      description="Where people hear about a release."
      layout="beside"
      title="After you publish"
    >
      <OptionRow
        hint="What is new, in a card, a window or behind a button of yours."
        label="In your app"
      >
        <ArrowLink href={links.embed}>Get the code</ArrowLink>
      </OptionRow>
      {isAdmin ? (
        <OptionRow
          hint="How many arrived, and who they did not reach."
          label="By email"
        >
          <ArrowLink href={links.emailReport}>View the results</ArrowLink>
        </OptionRow>
      ) : null}
    </SettingsSection>
  );
}

export function ChangelogSettingsPage() {
  const { isAdmin, orgSlug } = useProjectContext();
  const { save, settings } = useChangelogSettings();
  const setup = useSetupSheet();

  return (
    <ChangelogSubpage
      actions={
        isAdmin ? (
          <Button onClick={() => setup.setIsOpen(true)} variant="surface">
            Set up step by step
          </Button>
        ) : null
      }
      summary="How versions count up, and what goes to and from GitHub."
      title={PAGE_NAMES["/changelog/settings"]}
    >
      <div className="flex flex-col gap-12">
        {isAdmin ? null : (
          <ReadOnlyNotice
            membersHref={changelogLinks(orgSlug).members}
            toDo="change how releases work"
          />
        )}
        <SettingsSection
          description="The number a new release starts with."
          layout="beside"
          title="Versions"
        >
          <VersionRows onChange={save} settings={settings} />
        </SettingsSection>
        <GithubSection onChange={save} settings={settings} />
        {isAdmin ? <PastReleases /> : null}
        <AfterPublishing />
      </div>
      {isAdmin ? (
        <ReleaseSetup
          onOpenChange={setup.setIsOpen}
          onSave={save}
          open={setup.isOpen}
          settings={settings}
        />
      ) : null}
    </ChangelogSubpage>
  );
}
