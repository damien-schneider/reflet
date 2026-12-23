"use client";

import { useSearchParams } from "next/navigation";
import { Page } from "@/components/page/page-frame";
import { SectionMenu } from "@/components/page/section/section-menu";
import { TopBar } from "@/components/page/top-bar";
import { DevtoolsConnectionsSection } from "@/features/account/components/access/devtools-connections-section";
import { NotificationSettings } from "@/features/account/components/notifications/notification-settings";
import { ProfileSettings } from "@/features/account/components/profile/profile-settings";
import type { AccountPageId } from "@/features/account/lib/account-pages";
import {
  ACCOUNT_PAGES,
  accountPageHref,
  findAccountPage,
} from "@/features/account/lib/account-pages";
import { TeamToolsSection } from "@/features/team-access/team-tools-section";

const SUMMARY: Record<AccountPageId, string> = {
  devtools: "What can act for you outside Reflet, and how to end it.",
  notifications: "What Reflet tells you about, and where.",
  profile: "Who you are in Reflet and how you sign in.",
};

function ConnectedAppsPage() {
  return (
    <>
      <DevtoolsConnectionsSection />
      <TeamToolsSection />
    </>
  );
}

function AccountBar({ current }: { current: AccountPageId }) {
  const pages = ACCOUNT_PAGES.map(({ id, label }) => ({
    href: accountPageHref(id),
    label,
  }));
  const label = findAccountPage(current).label;
  return (
    <TopBar
      crumbs={[
        { label: "Account" },
        {
          label,
          menu: (
            <SectionMenu
              current={{ href: accountPageHref(current), label }}
              label="Account"
              pages={pages}
            />
          ),
        },
      ]}
    />
  );
}

export function AccountPage() {
  const tab = useSearchParams().get("tab");
  const { id, label } = findAccountPage(tab);

  return (
    <Page
      bar={<AccountBar current={id} />}
      key={id}
      summary={SUMMARY[id]}
      title={label}
    >
      <div className="flex flex-col gap-12">
        {id === "profile" ? (
          <ProfileSettings opensPassword={tab === "password"} />
        ) : null}
        {id === "notifications" ? (
          <NotificationSettings audience="team" />
        ) : null}
        {id === "devtools" ? <ConnectedAppsPage /> : null}
      </div>
    </Page>
  );
}
