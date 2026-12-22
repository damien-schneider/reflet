import type { TextMenuOption } from "@/components/list/text-menu";
import { TextMenu } from "@/components/list/text-menu";
import {
  EVERYONE,
  MINE,
  UNASSIGNED,
} from "@/features/inbox/lib/inbox-location";
import type { InboxRow, TeamMember } from "@/features/inbox/lib/inbox-types";

interface OwnerMenuProps {
  members: readonly TeamMember[];
  onChange: (owner: string) => void;
  /** Every conversation of the view, before this menu filters them. */
  rows: readonly InboxRow[];
  value: string;
  viewerId: string | undefined;
}

const ownerOptions = ({
  members,
  rows,
  viewerId,
}: Pick<OwnerMenuProps, "members" | "rows" | "viewerId">) => {
  const countOf = (owner: string | undefined) =>
    rows.filter((row) => row.assignedTo === owner).length;
  const teammates = members
    .filter((member) => member.id !== viewerId)
    .map((member) => ({
      count: countOf(member.id),
      label: member.name || member.email,
      value: member.id,
    }));
  return [
    { count: rows.length, label: "Everyone", value: EVERYONE },
    { count: countOf(viewerId ?? ""), label: "Yours", value: MINE },
    { count: countOf(undefined), label: "Unassigned", value: UNASSIGNED },
    ...teammates,
  ] satisfies TextMenuOption<string>[];
};

/** Whose conversations the list shows: "Everyone ⌄". */
export function OwnerMenu(props: OwnerMenuProps) {
  return (
    <TextMenu
      label="Answered by"
      onValueChange={props.onChange}
      options={ownerOptions(props)}
      value={props.value}
    />
  );
}
