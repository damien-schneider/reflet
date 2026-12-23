import { startTraversal } from "@/components/page/pane/scroll-memory";
import { loadPostHog } from "@/lib/posthog";

loadPostHog();

export function onRouterTransitionStart(
  _url: string,
  type: "push" | "replace" | "traverse"
) {
  if (type === "traverse") {
    startTraversal();
  }
}
