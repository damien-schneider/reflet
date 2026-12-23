import { startTraversal } from "@/components/page/pane/scroll-memory";
import { announceDeparture } from "@/lib/departure";
import { loadPostHog } from "@/lib/posthog";

loadPostHog();

export function onRouterTransitionStart(
  address: string,
  type: "push" | "replace" | "traverse"
) {
  if (type === "traverse") {
    startTraversal();
  }
  announceDeparture(address);
}
