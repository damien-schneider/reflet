import { Text } from "@ctrl-ui/react/ui/typography";
import { CodeLines } from "@/components/code/code-lines";
import type { CodeLanguage } from "@/components/code/code-tokens";
import { CopyButton } from "@/components/copy-button";

/** A line is known by its place and its text: a changed line is a new one, and fades in. */
const linesOf = (code: string) =>
  code.split("\n").map((text, index) => ({ id: `${index} ${text}`, text }));

interface CodeViewProps {
  code: string;
  copyLabel: string;
  language: CodeLanguage;
}

/** Long lines scroll inside the block, so the page never does. */
export function CodeView({ code, copyLabel, language }: CodeViewProps) {
  return (
    <div className="bg-well flex items-start rounded-xl">
      <pre className="min-w-0 flex-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)] py-5 pr-6 pl-5">
        <code className="flex flex-col gap-1">
          {linesOf(code).map(({ id, text }) => (
            <Text
              as="span"
              className="fade-in-0 animate-in min-h-[1.55em] whitespace-pre duration-(--duration-slow) motion-reduce:animate-none"
              key={id}
              mono
              size="body"
            >
              <CodeLines code={text} language={language} />
            </Text>
          ))}
        </code>
      </pre>
      <div className="shrink-0 pt-2 pr-2">
        <CopyButton label={copyLabel} value={code} />
      </div>
    </div>
  );
}
