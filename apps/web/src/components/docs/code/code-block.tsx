import { CodeLines } from "@/components/code/code-lines";
import type { CodeLanguage } from "@/components/code/code-tokens";
import { CodeSnippet } from "@/components/developer/code-snippet";

interface CodeBlockProps {
  code: string;
  /** Names the copy button. Defaults to the title, or to "code". */
  copyLabel?: string;
  language?: CodeLanguage;
  /** Where it goes, e.g. "app/layout.tsx". */
  title?: string;
}

/** Code to read and to paste, colored for its language. */
export function CodeBlock({
  code,
  copyLabel,
  language = "tsx",
  title,
}: CodeBlockProps) {
  return (
    <CodeSnippet
      code={code}
      copyLabel={copyLabel ?? (title ? `Copy ${title}` : undefined)}
      language={language}
      title={title}
    >
      <CodeLines code={code} language={language} />
    </CodeSnippet>
  );
}
