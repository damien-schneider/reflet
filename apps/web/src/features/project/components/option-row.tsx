import { Text } from "@ctrl-ui/react/ui/typography";

interface OptionRowProps {
  /** One control: a switch, a TextMenu, a short field. */
  children: React.ReactNode;
  /** Takes the place of the hint while the value cannot be saved. */
  error?: string;
  hint?: React.ReactNode;
  hintId?: string;
  /** The id of the control, so a press on the words reaches it too. */
  htmlFor?: string;
  label: React.ReactNode;
}

/** A setting on one line: what it is on the left, its value on the right. */
export function OptionRow({
  children,
  error,
  hint,
  hintId,
  htmlFor,
  label,
}: OptionRowProps) {
  const name = (
    <Text as="span" className="flex items-center gap-2" weight="medium">
      {label}
    </Text>
  );
  return (
    <div className="flex min-h-10 items-center justify-between gap-x-6 gap-y-2">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-1">
        {htmlFor ? <label htmlFor={htmlFor}>{name}</label> : name}
        {error ? (
          <Text as="p" id={hintId} role="alert" size="label" tone="danger">
            {error}
          </Text>
        ) : null}
        {hint && !error ? (
          <Text
            as="p"
            className="max-w-prose text-pretty"
            id={hintId}
            size="label"
            tone="muted"
          >
            {hint}
          </Text>
        ) : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}
