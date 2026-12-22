"use client";

import { toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import type { Doc, Id } from "@reflet/backend/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { TextMenu } from "@/components/list/text-menu";
import { convexErrorMessage } from "@/lib/convex-error-message";

const NONE = "none";

interface MilestoneFieldProps {
  milestones: readonly Pick<Doc<"milestones">, "_id" | "name" | "status">[];
  saveRelease: () => Promise<Id<"releases">>;
  value: Id<"milestones"> | undefined;
}

/** The milestone a release completes. */
export function MilestoneField({
  milestones,
  saveRelease,
  value,
}: MilestoneFieldProps) {
  const updateRelease = useMutation(api.changelog.mutations.update);
  const options = milestones.filter(
    ({ _id, status }) => status === "active" || _id === value
  );

  const handleChange = async (next: string) => {
    const milestoneId = options.find(({ _id }) => _id === next)?._id ?? null;
    try {
      await updateRelease({ id: await saveRelease(), milestoneId });
    } catch (error) {
      toast.error(
        convexErrorMessage(error, "Couldn’t save the milestone. Try again.")
      );
    }
  };

  return (
    <TextMenu
      align="start"
      className="-ms-2"
      label="Milestone"
      onValueChange={handleChange}
      options={[
        { label: "None", value: NONE },
        ...options.map(({ _id, name }) => ({ label: name, value: _id })),
      ]}
      value={value ?? NONE}
    />
  );
}
