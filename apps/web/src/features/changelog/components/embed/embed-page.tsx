"use client";

import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { api } from "@reflet/backend/convex/_generated/api";
import { DEFAULT_PRIMARY_COLOR } from "@reflet/backend/convex/widget/defaults";
import { useQuery } from "convex/react";
import { useState } from "react";
import { PreviewPage } from "@/components/page/preview-page";
import { TopBar } from "@/components/page/top-bar";
import { EmbedInstall } from "@/features/changelog/components/embed/embed-install";
import { LookOptions } from "@/features/changelog/components/embed/look-options";
import type { WidgetLook } from "@/features/changelog/lib/embed/widget-look";
import { changelogLinks } from "@/features/changelog/lib/releases/release-links";
import { useProjectContext } from "@/features/project/components/project-context";
import { WidgetPreview } from "@/features/widget-settings/components/widget-preview";

const TITLE = "What’s new, in your app";
const CHANGELOG_PATH = "/api/v1/feedback/changelog";

type Choice = Omit<WidgetLook, "primaryColor">;

const FIRST_CHOICE: Choice = {
  mode: "card",
  position: "bottom-right",
  theme: "auto",
};

const isEmpty = (answers: Record<string, string>): boolean =>
  answers[CHANGELOG_PATH] === "[]";

/** The releases inside a product: pick a look, see it, take the code. */
export function EmbedPage() {
  const { organizationId, orgSlug } = useProjectContext();
  const org = useQuery(api.organizations.queries.getBySlug, { slug: orgSlug });
  const answers = useQuery(api.organizations.widget_preview.get, {
    organizationId,
  });
  const [choice, setChoice] = useState<Choice>(FIRST_CHOICE);
  const { list } = changelogLinks(orgSlug);
  const look = org && {
    ...choice,
    primaryColor: org.primaryColor ?? DEFAULT_PRIMARY_COLOR,
  };

  return (
    <PreviewPage
      bar={
        <TopBar
          back={{ href: list, label: "Releases" }}
          crumbs={[
            { href: list, label: "Changelog" },
            { label: "In your app" },
          ]}
        />
      }
      preview={
        look && answers ? (
          <WidgetPreview
            draft={{ answers, kind: "changelog", look }}
            emptyReason={
              isEmpty(answers)
                ? "It shows itself once a release is published."
                : undefined
            }
          />
        ) : null
      }
      previewLabel="Preview"
      title={TITLE}
    >
      <Text as="p" className="text-pretty" tone="muted">
        People read your releases without leaving your product. New ones show up
        by themselves.
      </Text>
      {look ? (
        <>
          <LookOptions
            look={look}
            onChange={(changes) => setChoice({ ...choice, ...changes })}
          />
          <EmbedInstall look={look} />
        </>
      ) : (
        <Skeleton className="h-52 w-full" />
      )}
    </PreviewPage>
  );
}
