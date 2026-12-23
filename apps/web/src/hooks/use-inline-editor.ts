import { useState } from "react";
import { takeFocus } from "@/lib/take-focus";

/**
 * A form in the place of what it changes. Closing it removes what had focus,
 * so give `backRef` to the control that opens it: people go on from there.
 */
export function useInlineEditor({ startsOpen = false } = {}) {
  const [step, setStep] = useState<"edited" | "editing" | "read">(
    startsOpen ? "editing" : "read"
  );
  return {
    backRef: step === "edited" ? takeFocus : undefined,
    close: () => setStep("edited"),
    isEditing: step === "editing",
    open: () => setStep("editing"),
  };
}
