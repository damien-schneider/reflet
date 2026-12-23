import { ButtonLink } from "@ctrl-ui/react/ui/button";
import Link from "next/link";
import { Notice } from "@/components/state/notice";

interface ReadOnlyNoticeProps {
  /** Layout only. */
  className?: string;
  /** Where the people who can change it are listed. */
  membersHref?: string;
  /** What an admin can do here, e.g. "change portal settings". */
  toDo: string;
}

/** For a member without the rights, instead of a page of dead controls. */
export function ReadOnlyNotice({
  className,
  membersHref,
  toDo,
}: ReadOnlyNoticeProps) {
  return (
    <Notice
      action={
        membersHref ? (
          <ButtonLink render={<Link href={membersHref} />} variant="surface">
            View members
          </ButtonLink>
        ) : undefined
      }
      className={className}
    >
      Read only. Ask an admin to {toDo}.
    </Notice>
  );
}
