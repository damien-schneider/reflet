import { Text } from "@ctrl-ui/react/ui/typography";
import { diffWordsWithSpace } from "diff";

interface TextDiffProps {
  current: string;
  label: string;
  proposed: string;
}

/** Every part with its place, which tells two equal words apart. */
const diffParts = (current: string, proposed: string) => {
  let end = 0;
  return diffWordsWithSpace(current, proposed).map((part) => {
    end += part.value.length;
    return { ...part, end };
  });
};

function DiffPart({
  added,
  removed,
  value,
}: Pick<ReturnType<typeof diffParts>[number], "added" | "removed" | "value">) {
  if (added) {
    return (
      <ins className="bg-olive-soft text-foreground rounded-sm no-underline">
        {value}
      </ins>
    );
  }
  return removed ? <del className="text-muted-foreground">{value}</del> : value;
}

/** Your words crossed out, the new ones marked. */
export function TextDiff({ current, label, proposed }: TextDiffProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Text as="p" size="caption" tone="muted" weight="medium">
        {label}
      </Text>
      <div className="text-prose max-h-72 overflow-y-auto whitespace-pre-wrap">
        <Text as="p">
          {diffParts(current, proposed).map(({ end, ...part }) => (
            <DiffPart key={end} {...part} />
          ))}
        </Text>
      </div>
    </div>
  );
}
