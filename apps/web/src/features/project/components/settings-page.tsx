import { cn } from "@ctrl-ui/react/lib/cn";
import { useId } from "react";
import { Page } from "@/components/page/page-frame";
import { SectionHead } from "@/components/page/section/section-head";
import { SectionBar } from "@/features/dashboard/components/section-bar";
import { useOptionalProject } from "@/features/project/components/project-context";

interface SettingsPageProps {
  /** Beside the title: the one thing to do here, e.g. "New key". */
  actions?: React.ReactNode;
  /** In the bar, where they stay in reach while the page scrolls: Save. */
  barActions?: React.ReactNode;
  children: React.ReactNode;
  /** One sentence under the title. `null` while it loads. */
  description?: React.ReactNode;
  title: React.ReactNode;
}

/** The frame of a settings page. Inside a workspace it brings the page menu. */
export function SettingsPage({
  actions,
  barActions,
  children,
  description,
  title,
}: SettingsPageProps) {
  const project = useOptionalProject();

  return (
    <Page
      actions={actions}
      bar={
        project ? (
          <SectionBar
            actions={barActions}
            isAdmin={project.isAdmin}
            orgSlug={project.orgSlug}
          />
        ) : undefined
      }
      summary={description}
      title={title}
    >
      <div className="flex flex-1 flex-col gap-12">{children}</div>
    </Page>
  );
}

interface SettingsSectionProps {
  actions?: React.ReactNode;
  children: React.ReactNode;
  description?: React.ReactNode;
  /** A table or a list of rows needs the whole width under its title. */
  layout?: "beside" | "stacked";
  title: React.ReactNode;
}

/**
 * A group of settings. On a wide screen its title and what it is for stand
 * beside the controls, so a page of settings reads like a page of sentences.
 */
export function SettingsSection({
  actions,
  children,
  description,
  layout = "stacked",
  title,
}: SettingsSectionProps) {
  const headingId = useId();
  const isBeside = layout === "beside";
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex flex-col gap-4",
        isBeside &&
          "lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-12"
      )}
    >
      <SectionHead
        actions={actions}
        hint={description}
        id={headingId}
        title={title}
      />
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}
