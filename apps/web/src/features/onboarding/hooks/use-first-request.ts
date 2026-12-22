import { api } from "@reflet/backend/convex/_generated/api";
import type { Id } from "@reflet/backend/convex/_generated/dataModel";
import { MAX_TITLE_LENGTH } from "@reflet/backend/convex/shared/constants";
import { useMutation } from "convex/react";
import { useState } from "react";
import { convexErrorMessage } from "@/lib/convex-error-message";
import { withPending } from "@/lib/with-pending";

interface AddedRequest {
  id: Id<"feedback">;
  title: string;
}

const findProblem = (title: string): string | null => {
  if (title.length === 0) {
    return "Say in a few words what somebody asked for.";
  }
  return title.length > MAX_TITLE_LENGTH
    ? `That is ${title.length - MAX_TITLE_LENGTH} characters too long for a title.`
    : null;
};

/** Writes real requests down, one title at a time. */
export function useFirstRequest(organizationId: Id<"organizations">) {
  const create = useMutation(api.feedback.mutations.create);
  const [title, setTitle] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [added, setAdded] = useState<AddedRequest | null>(null);

  const add = async () => {
    const trimmed = title.trim();
    const issue = findProblem(trimmed);
    if (issue || isAdding) {
      setProblem(issue);
      return;
    }
    await withPending(setIsAdding, async () => {
      try {
        const id = await create({
          description: "",
          organizationId,
          title: trimmed,
        });
        setAdded({ id, title: trimmed });
        setTitle("");
      } catch (error) {
        setProblem(
          convexErrorMessage(error, "Couldn’t add the request. Try again.")
        );
      }
    });
  };

  const change = (next: string) => {
    setTitle(next);
    setProblem(null);
  };

  return { add, added, change, isAdding, problem, title };
}
