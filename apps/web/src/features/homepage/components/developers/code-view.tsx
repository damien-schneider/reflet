import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { CopyButton } from "@/components/copy-button";
import type { CodeInk } from "@/features/homepage/components/developers/highlight-code";
import { highlightCode } from "@/features/homepage/components/developers/highlight-code";

const INK_CLASS: Record<CodeInk, string> = {
  comment: "text-muted-foreground",
  keyword: "text-warning-text",
  plain: "",
  string: "text-brand-text",
};

interface CodeViewProps {
  code: string;
  copyLabel: string;
}

/** Long lines scroll inside the block, so the page never does. */
export function CodeView({ code, copyLabel }: CodeViewProps) {
  return (
    <div className="bg-well flex items-start rounded-xl">
      <pre className="min-w-0 flex-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_calc(100%-1.5rem),transparent)] py-5 pr-6 pl-5">
        <code className="flex flex-col gap-1">
          {highlightCode(code).map(({ id, spans }) => (
            <Text
              as="span"
              className="fade-in-0 animate-in min-h-[1.55em] whitespace-pre duration-(--duration-slow) motion-reduce:animate-none"
              key={id}
              mono
              size="body"
            >
              {spans.map(({ at, ink, text }) => (
                <span className={cn(INK_CLASS[ink])} key={at}>
                  {text}
                </span>
              ))}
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
