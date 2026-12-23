import { useRouter } from "next/navigation";
import type { RowTarget } from "@/features/command-palette/lib/rows/search-row";

type LeavingTarget = Extract<RowTarget, { kind: "action" | "link" }>;

/** Goes to a page, or does the thing. The dialog is closed by then. */
export const useLeaveFor = (): ((
  target: LeavingTarget,
  isNewTab: boolean
) => void) => {
  const router = useRouter();
  return (target, isNewTab) => {
    if (target.kind === "action") {
      target.run();
      return;
    }
    if (target.isNewTab || isNewTab) {
      window.open(target.href, "_blank", "noopener");
      return;
    }
    router.push(target.href);
  };
};
