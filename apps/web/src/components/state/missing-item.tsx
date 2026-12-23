import { LinkBreakIcon } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/state/empty-state";

interface MissingItemProps {
  /** One Button: the way to everything that is still there. */
  action?: React.ReactNode;
  /** A second way out. */
  children?: React.ReactNode;
  /** Why, where it can be something else than deleted. */
  description?: string;
  headingLevel?: 1 | 2;
  /** What was asked for, in one word: "request", "conversation". */
  thing: string;
}

export const missingTitle = (thing: string) => `This ${thing} isn’t here`;

/** Said the same way everywhere, for a link that leads to nothing any more. */
export function MissingItem({
  description = "It was deleted, or the link is not complete.",
  thing,
  ...state
}: MissingItemProps) {
  return (
    <EmptyState
      description={description}
      icon={<LinkBreakIcon aria-hidden="true" />}
      title={missingTitle(thing)}
      {...state}
    />
  );
}
