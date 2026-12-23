import type { FormErrors } from "@ctrl-ui/react/ui/form";
import { useState } from "react";

/** What is missing or wrong now, by the name of its field. Null when it is fine. */
export type FormProblems = Record<string, string | null>;

/**
 * The button of a form never sleeps: pressing it is how people learn what is
 * missing. From then on each field says it until it is right. Give `errors` to
 * a Control UI Form, which also moves the focus to the first of them.
 */
export function useProblems(problems: FormProblems) {
  const [isTried, setIsTried] = useState(false);
  const errors: FormErrors = {};
  for (const [field, problem] of Object.entries(problems)) {
    if (problem) {
      errors[field] = problem;
    }
  }

  /** False keeps the form where it is, with its problems on show. */
  const isReady = (): boolean => {
    setIsTried(true);
    return Object.keys(errors).length === 0;
  };

  return { errors: isTried ? errors : {}, isReady };
}
