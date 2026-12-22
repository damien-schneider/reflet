import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CopyButton } from "@/components/copy-button";

interface CodeSnippetProps {
  /** Layout only. */
  className?: string;
  code: string;
  /** Names the copy button when a page shows several snippets. */
  copyLabel?: string;
  /** Where it goes, e.g. "app/layout.tsx". */
  title?: string;
}

/** A few lines of code. Long lines scroll, so the code stays readable. */
export function CodeSnippet({
  className,
  code,
  copyLabel = "Copy code",
  title,
}: CodeSnippetProps) {
  return (
    <div className={cn("bg-well relative rounded-xl", className)}>
      <div className="absolute end-1.5 top-1.5">
        <CopyButton label={copyLabel} value={code} />
      </div>
      {title ? (
        <div className="ps-4.5 pe-12 pt-3">
          <Text mono size="caption" tone="muted">
            {title}
          </Text>
        </div>
      ) : null}
      <pre className="overflow-x-auto rounded-[inherit] px-4.5 py-3.5 pe-12">
        <Text as="code" className="whitespace-pre" mono size="label">
          {code}
        </Text>
      </pre>
    </div>
  );
}
