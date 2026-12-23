import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CopyButton } from "@/components/copy-button";

interface CommandRowProps {
  /** Layout only. */
  className?: string;
  command: string;
  /** Names the copy button when a page shows several commands. */
  copyLabel?: string;
}

/** One line to run in a terminal. It wraps on a phone, so nothing is cut off. */
export function CommandRow({
  className,
  command,
  copyLabel = "Copy command",
}: CommandRowProps) {
  return (
    <div
      className={cn(
        "bg-well flex min-h-11 items-center gap-2 rounded-lg py-1.5 ps-4 pe-1.5",
        className
      )}
    >
      <div className="min-w-0 flex-1 py-1">
        <Text
          as="code"
          className="block wrap-anywhere whitespace-pre-wrap select-all"
          mono
          size="label"
        >
          {command}
        </Text>
      </div>
      <CopyButton label={copyLabel} value={command} />
    </div>
  );
}
