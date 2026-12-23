import { Bell, ListChecks, UserCircle } from "@phosphor-icons/react";
import { api } from "@reflet/backend/convex/_generated/api";
import type { MemberOrganization } from "@reflet/backend/convex/organizations/queries";
import { useQuery } from "convex/react";
import { useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { useContentSearch } from "@/features/command-palette/hooks/use-content-search";
import { useSearchActions } from "@/features/command-palette/hooks/use-search-actions";
import { arrangeGroups } from "@/features/command-palette/lib/arrange-groups";
import type { Findable } from "@/features/command-palette/lib/rows/page-rows";
import {
  personalPage,
  sectionPages,
  workspacePages,
} from "@/features/command-palette/lib/rows/page-rows";
import type { SearchGroup } from "@/features/command-palette/lib/rows/search-row";
import { workspaceItems } from "@/features/command-palette/lib/rows/workspace-rows";
import { parseSearch } from "@/features/command-palette/lib/search-scope";
import type { Section } from "@/features/dashboard/lib/navigation/sections";
import type { SetupProgress } from "@/features/onboarding/hooks/use-setup-progress";
import { useSetupProgress } from "@/features/onboarding/hooks/use-setup-progress";
import { newRequestsAtom } from "@/store/requests";

const PERSONAL_PAGES: readonly Findable[] = [
  personalPage({
    href: "/dashboard/account",
    icon: UserCircle,
    keywords: ["profile", "password", "email", "name", "photo"],
    snippet: "Your name, photo and sign in",
    title: "Your account",
  }),
  personalPage({
    href: "/dashboard/account?tab=notifications",
    icon: Bell,
    keywords: ["emails", "push", "alerts"],
    snippet: "What Reflet tells you, and how",
    title: "Your notifications",
  }),
];

const setupPage = ({ done, href, total }: SetupProgress): Findable =>
  personalPage({
    href,
    icon: ListChecks,
    keywords: ["setup", "onboarding", "checklist", "welcome", "start"],
    snippet: `${done} of ${total} done`,
    title: "Getting started",
  });

interface SearchPlace {
  org: MemberOrganization | undefined;
  sections: readonly Section[];
}

/** Everything the dialog shows for what is typed. */
export const useSearchGroups = (
  query: string,
  { org, sections }: SearchPlace
): { groups: SearchGroup[]; isSearching: boolean } => {
  const router = useRouter();
  const changeNewRequest = useSetAtom(newRequestsAtom);
  const { answer, isSearching } = useContentSearch(org?._id, query);
  const actions = useSearchActions(org);
  const workspaces = useQuery(api.organizations.queries.list) ?? [];

  const addRequest =
    ({ _id, slug }: MemberOrganization) =>
    (title: string) => {
      changeNewRequest({ change: { title }, place: _id });
      router.push(`/dashboard/${slug}?new=1`);
    };
  const progress = useSetupProgress(org);
  const setup = progress ? [setupPage(progress)] : [];
  const others = workspaces.filter(({ slug }) => slug !== org?.slug);
  const sources = {
    actions,
    content: answer,
    onAddRequest: org ? addRequest(org) : undefined,
    pages: [...setup, ...workspacePages(sections), ...PERSONAL_PAGES],
    startPages: org ? [...setup, ...sectionPages(sections)] : PERSONAL_PAGES,
    workspaces: workspaceItems(others),
  };
  return {
    groups: arrangeGroups(parseSearch(query), sources, org?.slug),
    isSearching,
  };
};
