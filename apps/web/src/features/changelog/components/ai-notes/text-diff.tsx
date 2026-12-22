import { Text } from "@ctrl-ui/react/ui/typography";
import { diffWordsWithSpace } from "diff";

interface TextDiffProps {
  current: string;
  label: string;
  proposed: string;
}

/** Your words crossed out, the new ones marked. */
export function TextDiff({ current, label, proposed }: TextDiffProps) {
  let offset = 0;
  const parts = diffWordsWithSpace(current, proposed).map(
    ({ added, removed, value }) => {
      const key = `${offset}-${added ? "added" : "kept"}`;
      offset += value.length;
      if (added) {
        return (
          <ins
            className="bg-olive-soft text-foreground rounded-sm no-underline"
            key={key}
          >
            {value}
          </ins>
        );
      }
      if (removed) {
        return (
          <del className="text-muted-foreground" key={key}>
            {value}
          </del>
        );
      }
      return <span key={key}>{value}</span>;
    }
  );

  return (
    <div className="flex flex-col gap-1.5">
      <Text as="p" size="caption" tone="muted" weight="medium">
        {label}
      </Text>
      <div className="text-prose max-h-72 overflow-y-auto whitespace-pre-wrap">
        <Text as="p">{parts}</Text>
      </div>
    </div>
  );
}
