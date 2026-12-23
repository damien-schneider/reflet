import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CodeScroll } from "@/components/code/code-scroll";
import { CopyButton } from "@/components/copy-button";

interface CodeSnippetProps {
  /** The same code with colors. Without it the code stays plain. */
  children?: React.ReactNode;
  /** Layout only. */
  className?: string;
  code: string;
  /** Names the copy button when a page shows several snippets. */
  copyLabel?: string;
  /** Kept on the code, for people and tools that copy the page. */
  language?: string;
  /** Where it goes, e.g. "app/layout.tsx". */
  title?: string;
}

/** A few lines of code. Long lines scroll, so the code stays readable. */
export function CodeSnippet({
  children,
  className,
  code,
  copyLabel = "Copy code",
  language,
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
      <CodeScroll
        // Without a title the button sits next to the first line.
        className={title ? "rounded-[inherit]" : "me-11 rounded-s-[inherit]"}
        label={title}
      >
        <pre
          className="w-max min-w-full px-4.5 py-3.5"
          data-language={language}
        >
          <Text as="code" className="whitespace-pre" mono size="label">
            {children ?? code}
          </Text>
        </pre>
      </CodeScroll>
    </div>
  );
}
