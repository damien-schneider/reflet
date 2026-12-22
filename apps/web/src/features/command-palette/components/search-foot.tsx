import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ArrowDown, ArrowElbowDownLeft, ArrowUp } from "@phosphor-icons/react";

interface SearchFootProps {
  hint: string | null;
  /** What Enter does with the highlighted row. */
  verb: string | undefined;
}

/** The keys, and what they do right now. Decoration: a reader hears the list. */
export function SearchFoot({ hint, verb }: SearchFootProps) {
  return (
    <div
      aria-hidden="true"
      className="bg-side flex items-center gap-4 px-5 py-3 max-sm:hidden pointer-coarse:hidden"
    >
      {verb ? (
        <Text
          as="span"
          className="flex items-center gap-1.5"
          size="label"
          tone="muted"
        >
          {verb}
          <Kbd>
            <ArrowElbowDownLeft className="size-3" />
          </Kbd>
        </Text>
      ) : null}
      <Text
        as="span"
        className="flex items-center gap-1.5"
        size="label"
        tone="muted"
      >
        Move
        <Kbd>
          <ArrowUp className="size-3" />
          <ArrowDown className="size-3" />
        </Kbd>
      </Text>
      {hint ? (
        <Text as="span" className="ms-auto truncate" size="label" tone="muted">
          {hint}
        </Text>
      ) : null}
    </div>
  );
}
