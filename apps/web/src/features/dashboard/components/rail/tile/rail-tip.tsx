import { Text } from "@ctrl-ui/react/ui/typography";

interface RailTipProps {
  /** What waits there, e.g. "3 waiting". */
  detail?: string;
  /** e.g. "G I". */
  keys?: string;
  label: string;
}

/** "Inbox · 3 waiting · G I", on the dark ground of a tooltip. */
export function RailTip({ detail, keys, label }: RailTipProps) {
  return (
    <span className="flex items-center gap-2">
      <Text as="span" size="caption" weight="semibold">
        {label}
      </Text>
      {detail ? (
        <span className="opacity-70">
          <Text as="span" size="caption">
            {detail}
          </Text>
        </span>
      ) : null}
      {keys ? (
        <kbd className="rounded-[4px] border border-current/20 px-1.25 whitespace-nowrap">
          <span className="opacity-70">
            <Text as="span" size="micro" weight="medium">
              {keys}
            </Text>
          </span>
        </kbd>
      ) : null}
    </span>
  );
}
