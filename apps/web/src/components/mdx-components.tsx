import { cn } from "@ctrl-ui/react/lib/cn";
import {
  MarkdownBlockquote,
  MarkdownInlineCode,
} from "@ctrl-ui/react/ui/markdown-elements";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@ctrl-ui/react/ui/table";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import type { MDXComponents } from "mdx/types";
import Image from "next/image";
import type { ReactNode } from "react";
import { Children, isValidElement } from "react";
import { CodeBlock } from "@/components/docs/code/code-block";
import type { CodeLanguage } from "@/components/docs/code/code-tokens";
import { INLINE_CODE } from "@/components/docs/prose/docs-prose";
import { DocsLink } from "@/components/docs/prose/rich-text";
import { HeadingAnchor } from "@/components/heading-anchor";
import { headingSlug } from "@/lib/heading-slug";

interface BlockProps {
  children?: ReactNode;
}

const FENCE_LANGUAGES: Record<string, CodeLanguage> = {
  "language-bash": "bash",
  "language-javascript": "tsx",
  "language-ts": "ts",
  "language-tsx": "tsx",
};

function MdxSectionHeading({ children }: BlockProps) {
  const id = headingSlug(children);
  return (
    <Heading
      className="mt-12 mb-4 scroll-mt-24 text-balance [--text-heading-2:clamp(1.5rem,1.3rem+0.8vw,1.75rem)]"
      id={id}
      level={2}
      size="heading-2"
      weight="semibold"
    >
      <HeadingAnchor id={id}>{children}</HeadingAnchor>
    </Heading>
  );
}

function MdxSubheading({ children }: BlockProps) {
  const id = headingSlug(children);
  return (
    <Heading
      className="mt-9 mb-3 scroll-mt-24 text-balance"
      id={id}
      level={3}
      size="heading-3"
      weight="semibold"
    >
      <HeadingAnchor id={id}>{children}</HeadingAnchor>
    </Heading>
  );
}

function MdxParagraph({ children }: BlockProps) {
  return (
    <div className={cn("text-prose mb-5", INLINE_CODE)}>
      <Text as="p" className="text-pretty" size="body-lg">
        {children}
      </Text>
    </div>
  );
}

function MdxList({ children, ordered }: BlockProps & { ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";
  return (
    <div className={cn("text-prose my-5", INLINE_CODE)}>
      <List
        className={cn(
          "marker:text-muted-foreground flex flex-col gap-2 ps-6",
          ordered ? "list-decimal marker:tabular-nums" : "list-disc"
        )}
      >
        {children}
      </List>
    </div>
  );
}

const plainText = (node: ReactNode): string =>
  typeof node === "string" ? node : "";

/** A fenced block: `<pre><code class="language-…">` as MDX writes it. */
function MdxPre({ children }: BlockProps) {
  if (!isValidElement<BlockProps & { className?: string }>(children)) {
    return <pre>{children}</pre>;
  }
  const { children: code, className = "" } = children.props;
  return (
    <div className="my-6">
      <CodeBlock
        code={plainText(code).trimEnd()}
        language={FENCE_LANGUAGES[className] ?? "text"}
      />
    </div>
  );
}

function MdxCell({ children }: BlockProps) {
  return (
    <TableCell className="min-w-24 align-top whitespace-normal">
      <div className={cn("text-prose", INLINE_CODE)}>
        <Text as="div" size="label">
          {children}
        </Text>
      </div>
    </TableCell>
  );
}

const TEXT_COMPONENTS: MDXComponents = {
  a: ({ children, href }) => <DocsLink href={href ?? "#"}>{children}</DocsLink>,
  blockquote: ({ children }) => (
    <MarkdownBlockquote>{children}</MarkdownBlockquote>
  ),
  code: ({ children }) => <MarkdownInlineCode>{children}</MarkdownInlineCode>,
  h2: MdxSectionHeading,
  h3: MdxSubheading,
  h4: ({ children }) => (
    <Heading className="mt-7 mb-2" level={4} size="heading-4" weight="semibold">
      {children}
    </Heading>
  ),
  hr: () => <hr className="border-border my-12" />,
  img: ({ alt, src }) => (
    <Image
      alt={alt ?? ""}
      className="my-8 h-auto w-full rounded-xl"
      height={400}
      src={src ?? ""}
      width={800}
    />
  ),
  li: ({ children }) => (
    <li className="ps-1 text-pretty">
      <Text as="div" size="body-lg">
        {children}
      </Text>
    </li>
  ),
  ol: ({ children }) => <MdxList ordered>{children}</MdxList>,
  p: MdxParagraph,
  pre: MdxPre,
  ul: ({ children }) => <MdxList>{children}</MdxList>,
};

/** Markdown leaves line breaks between rows and cells, where HTML allows no text. */
const cellsOnly = (children: ReactNode) =>
  Children.toArray(children).filter((child) => typeof child !== "string");

const TABLE_COMPONENTS: MDXComponents = {
  table: ({ children }) => (
    <div className="-mx-3.5 my-8 overflow-x-auto tabular-nums">
      <Table>{cellsOnly(children)}</Table>
    </div>
  ),
  tbody: ({ children }) => <TableBody>{cellsOnly(children)}</TableBody>,
  td: MdxCell,
  th: ({ children }) => (
    <TableHead>
      <Text size="caption" tone="muted" weight="medium">
        {children}
      </Text>
    </TableHead>
  ),
  thead: ({ children }) => <TableHeader>{cellsOnly(children)}</TableHeader>,
  tr: ({ children }) => <TableRow>{cellsOnly(children)}</TableRow>,
};

/** How the posts look: the same type, tables and code as the docs. */
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return { ...TEXT_COMPONENTS, ...TABLE_COMPONENTS, ...components };
}
