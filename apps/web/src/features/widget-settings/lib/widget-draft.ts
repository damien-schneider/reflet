import type { api } from "@reflet/backend/convex/_generated/api";
import type { WidgetConfig } from "@reflet/backend/convex/organizations/widget_config";
import type { FunctionReturnType } from "convex/server";
import type { WidgetLook } from "@/features/changelog/lib/embed/widget-look";

/** A live chat as the embedded script reads it. */
export type ChatConfig = NonNullable<
  FunctionReturnType<typeof api.widget.public.getConfig>
>;

/** `react` is the component `reflet-cli init` adds, `script` the tag. */
export type WidgetInstall = "react" | "script";

/** Whose widget it is. The panel shows the logo, or the initial without one. */
export interface DraftWorkspace {
  logo?: string;
  name: string;
  slug: string;
}

/** What the preview of the Widgets page and of the What’s new page shows. */
export type WidgetDraft =
  | {
      /** What the public API answers, by path. */
      answers: Record<string, string>;
      config: WidgetConfig;
      install: WidgetInstall;
      kind: "feedback";
      primaryColor?: string;
      workspace: DraftWorkspace;
    }
  | {
      answers: Record<string, string>;
      kind: "changelog";
      look: WidgetLook;
    }
  | { chat: ChatConfig; kind: "chat" };
