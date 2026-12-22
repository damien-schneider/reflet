import { Text, TextLink } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import type { ReactNode } from "react";

/** `code`, **strong** or [a link](/docs). */
const PIECES =
  /`(?<code>[^`]+)`|\*\*(?<strong>[^*]+)\*\*|\[(?<label>[^\]]+)\]\((?<href>[^)\s]+)\)/g;

interface DocsLinkProps {
  children: ReactNode;
  href: string;
}

export function DocsLink({ children, href }: DocsLinkProps) {
  return href.startsWith("http") ? (
    <TextLink href={href} rel="noopener noreferrer" target="_blank">
      {children}
    </TextLink>
  ) : (
    <TextLink render={<Link href={href} />}>{children}</TextLink>
  );
}

/**
 * Sentences of the docs are written like Markdown, so names, links and text
 * read the same in the source as on the page.
 */
export function richText(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let at = 0;
  for (const match of text.matchAll(PIECES)) {
    const { code, href, label, strong } = match.groups ?? {};
    nodes.push(text.slice(at, match.index));
    if (code) {
      nodes.push(
        <Text as="code" key={match.index} mono size="label">
          {code}
        </Text>
      );
    } else if (strong) {
      nodes.push(
        <Text as="strong" key={match.index} weight="medium">
          {strong}
        </Text>
      );
    } else if (href && label) {
      nodes.push(
        <DocsLink href={href} key={match.index}>
          {richText(label)}
        </DocsLink>
      );
    }
    at = match.index + match[0].length;
  }
  nodes.push(text.slice(at));
  return nodes.filter((node) => node !== "");
}
