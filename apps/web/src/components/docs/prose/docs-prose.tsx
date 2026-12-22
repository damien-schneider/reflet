import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { RichText } from "@/components/docs/prose/rich-text";

/** Names of props, methods and files inside a sentence. */
export const INLINE_CODE =
  "[&_code]:bg-well [&_code]:text-foreground [&_code]:rounded-sm [&_code]:px-1 [&_code]:py-0.5 [&_code]:wrap-anywhere";

/** One paragraph, with `code` and [links](/docs) as in Markdown. */
export function DocsText({ children }: { children: string }) {
  return (
    <div className={cn("text-prose", INLINE_CODE)}>
      <Text as="p" className="text-pretty">
        <RichText text={children} />
      </Text>
    </div>
  );
}

interface DocsListProps {
  items: readonly string[];
  /** Steps in the order to do them. */
  ordered?: boolean;
}

export function DocsList({ items, ordered = false }: DocsListProps) {
  const List = ordered ? "ol" : "ul";
  return (
    <div className={cn("text-prose", INLINE_CODE)}>
      <List
        className={cn(
          "marker:text-muted-foreground flex flex-col gap-2 ps-5",
          ordered ? "list-decimal marker:tabular-nums" : "list-disc"
        )}
      >
        {items.map((item) => (
          <li className="ps-1 text-pretty" key={item}>
            <Text>
              <RichText text={item} />
            </Text>
          </li>
        ))}
      </List>
    </div>
  );
}

/** One thing that goes wrong when it is missed. */
export function DocsNote({ children }: { children: string }) {
  return (
    <div
      className={cn("bg-warning-subtle rounded-xl px-4.5 py-3.5", INLINE_CODE)}
      role="note"
    >
      <Text as="p" className="text-pretty">
        <RichText text={children} />
      </Text>
    </div>
  );
}
