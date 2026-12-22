import type { ProductIconName } from "@/components/brand/product-icon-shapes";

/** What the welcome can really turn on. */
export type SwitchId = "portal" | "support";

export interface ChannelSwitch {
  hint: string;
  icon: ProductIconName;
  id: SwitchId;
  label: string;
}

export const channelSwitches = (address: string): ChannelSwitch[] => [
  {
    hint: `Customers post ideas, vote and see what shipped at ${address}`,
    icon: "feedback",
    id: "portal",
    label: "Public portal",
  },
  {
    hint: "Customers write to your team. Their messages land in your inbox",
    icon: "inbox",
    id: "support",
    label: "Support",
  },
];

export interface ChannelLink {
  hint: string;
  icon: ProductIconName | "github";
  label: string;
  /** Below /dashboard/<slug>. */
  path: string;
}

/** These need a step of your own, so a switch here would do nothing. */
export const CHANNEL_LINKS: readonly ChannelLink[] = [
  {
    hint: "Ideas, chat and what’s new inside your product",
    icon: "surveys",
    label: "Widget in your app",
    path: "in-app",
  },
  {
    hint: "Show whether your services are up. Add the addresses to watch",
    icon: "status",
    label: "Status page",
    path: "status",
  },
  {
    hint: "Link issues to requests and bring in your releases",
    icon: "github",
    label: "GitHub",
    path: "project/github",
  },
];
