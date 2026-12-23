import type { Member } from "@/features/feedback/workspace/types";
import type { Person } from "@/lib/person";
import { personName } from "@/lib/person";

export interface OwnerOption {
  /** The member's user id, or null for "No owner". */
  id: string | null;
  isViewer: boolean;
  /** What the list calls it: "Assign to me". */
  label: string;
  /** What a sentence calls it: "Maya Chen". */
  name: string;
  person: Person | null;
}

const personOf = ({ user }: Member): Person => ({
  avatarUrl: user?.image,
  email: user?.email,
  name: user?.name,
});

/** Me first, my colleagues by name, and the way out at the end. */
export const ownerOptions = (
  members: readonly Member[],
  viewerId: string | undefined
): OwnerOption[] => {
  const people = members
    .map((member): OwnerOption => {
      const person = personOf(member);
      const isViewer = member.userId === viewerId;
      return {
        id: member.userId,
        isViewer,
        label: isViewer ? "Assign to me" : personName(person),
        name: personName(person),
        person,
      };
    })
    .sort(
      (first, second) =>
        Number(second.isViewer) - Number(first.isViewer) ||
        first.name.localeCompare(second.name)
    );
  return [
    ...people,
    {
      id: null,
      isViewer: false,
      label: "No owner",
      name: "Nobody",
      person: null,
    },
  ];
};
