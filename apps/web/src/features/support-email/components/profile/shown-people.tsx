import { Checkbox } from "@ctrl-ui/react/ui/checkbox";
import {
  CheckboxGroup,
  CheckboxGroupItem,
} from "@ctrl-ui/react/ui/checkbox-group";
import { Text } from "@ctrl-ui/react/ui/typography";
import { useId } from "react";
import { PersonAvatar } from "@/components/person/person-avatar";
import { TaskError } from "@/features/support-email/components/task-error";
import { useEmailTask } from "@/features/support-email/hooks/use-email-task";
import type { ShowablePerson } from "@/features/support-email/lib/showable-people";
import { personName } from "@/lib/person";

interface ShownPeopleProps {
  /** The page has room for this many faces. */
  max: number;
  onSave: (shownMemberIds: string[]) => Promise<unknown>;
  people: readonly ShowablePerson[];
  shownIds: readonly string[];
}

/** Everybody on the team can be shown. Nobody is until somebody picks them. */
export function ShownPeople({
  max,
  onSave,
  people,
  shownIds,
}: ShownPeopleProps) {
  const id = useId();
  const { error, run } = useEmailTask("Couldn’t save who is shown. Try again.");
  const shown = new Set(shownIds);
  const isFull = shown.size >= max;
  return (
    <div className="flex flex-col gap-2">
      <Text id={`${id}-label`} weight="medium">
        People customers see
      </Text>
      <CheckboxGroup
        aria-describedby={`${id}-hint`}
        aria-labelledby={`${id}-label`}
        className="-ms-2 flex flex-row flex-wrap gap-x-4 gap-y-1"
        onValueChange={(checked) => run(() => onSave(checked))}
        value={[...shownIds]}
      >
        {people.map(({ isNamed, person, userId }) => {
          const isShown = shown.has(userId);
          return (
            <CheckboxGroupItem
              className="items-center"
              htmlFor={`${id}-${userId}`}
              key={userId}
            >
              <Checkbox
                disabled={!isShown && (isFull || !isNamed)}
                id={`${id}-${userId}`}
                value={userId}
              />
              <span className="flex min-h-8 min-w-0 items-center gap-2">
                <PersonAvatar person={person} size={24} />
                <Text as="span" className="truncate">
                  {personName(person)}
                </Text>{" "}
                {isNamed ? null : (
                  <Text as="span" size="label" tone="muted">
                    needs a name first
                  </Text>
                )}
              </span>
            </CheckboxGroupItem>
          );
        })}
      </CheckboxGroup>
      <Text id={`${id}-hint`} size="label" tone="muted">
        Up to {max}. Their name and picture only, never their email address.
      </Text>
      <TaskError>{error}</TaskError>
    </div>
  );
}
