import { cn } from "@ctrl-ui/react/lib/cn";
import { MarkdownInlineCode } from "@ctrl-ui/react/ui/markdown-elements";
import type { TypeSize } from "@ctrl-ui/react/ui/typography";
import { Heading, Text, TextLink } from "@ctrl-ui/react/ui/typography";
import type { ReactNode } from "react";
import { CodeScroll } from "@/components/code/code-scroll";
import type { Block } from "@/components/written/blocks";
import { parseBlocks } from "@/components/written/blocks";
import type { Inline } from "@/components/written/inline";
import { parseInline } from "@/components/written/inline";
import {
  linkOutsidePictures,
  linkOutsideVideo,
} from "@/components/written/outside-media";
import { WrittenImage } from "@/components/written/written-image";

/** The parts of a text never move on their own, so their place names them. */
const keyed = <Part,>(
  parts: readonly Part[],
  render: (part: Part, key: string) => ReactNode
): ReactNode[] => parts.map((part, index) => render(part, `part-${index}`));

const MARK = { emphasis: "em", strike: "s", strong: "strong" } as const;

const renderInline = (inline: Inline, key: string): ReactNode => {
  switch (inline.kind) {
    case "break":
      return <br key={key} />;
    case "code":
      return <MarkdownInlineCode key={key}>{inline.text}</MarkdownInlineCode>;
    case "image":
      return <WrittenImage alt={inline.alt} key={key} src={inline.src} />;
    case "link":
      return (
        <TextLink
          className="break-words"
          href={inline.href}
          key={key}
          rel="noopener noreferrer nofollow ugc"
          target="_blank"
        >
          {keyed(inline.children, renderInline)}
        </TextLink>
      );
    case "text":
      return inline.text;
    default: {
      const Mark = MARK[inline.kind];
      return <Mark key={key}>{keyed(inline.children, renderInline)}</Mark>;
    }
  }
};

const written = (
  text: string,
  { isFromOutside }: Pick<TextStyle, "isFromOutside">
): ReactNode[] => {
  const inlines = parseInline(text);
  return keyed(
    isFromOutside ? linkOutsidePictures(inlines) : inlines,
    renderInline
  );
};

const HEADING_SIZE = {
  1: "heading-2",
  2: "heading-3",
  3: "heading-4",
} as const satisfies Record<number, TypeSize>;

interface TextStyle {
  /** How far down the page's own headings the text starts. */
  headingLevel: 2 | 3;
  isFromOutside: boolean;
  size: TypeSize;
}

function TextHeading({
  block: { level, text },
  style,
}: {
  block: Block & { kind: "heading" };
  style: TextStyle;
}) {
  return (
    <Heading
      className="mt-2 text-balance break-words first:mt-0"
      level={
        style.headingLevel === 2 ? HEADING_FROM_2[level] : HEADING_FROM_3[level]
      }
      size={HEADING_SIZE[level]}
    >
      {written(text, style)}
    </Heading>
  );
}

const HEADING_FROM_2 = { 1: 2, 2: 3, 3: 4 } as const;
const HEADING_FROM_3 = { 1: 3, 2: 4, 3: 5 } as const;

function TextList({
  block: { isOrdered, items, start },
  style,
}: {
  block: Block & { kind: "list" };
  style: TextStyle;
}) {
  const List = isOrdered ? "ol" : "ul";
  return (
    <List
      className={cn(
        "marker:text-muted-foreground flex flex-col gap-1.5 ps-6",
        isOrdered ? "list-decimal" : "list-disc"
      )}
      start={isOrdered && start !== 1 ? start : undefined}
    >
      {keyed(items, (item, key) => (
        <li className="space-y-1.5 ps-1" key={key}>
          <Blocks blocks={item} style={style} />
        </li>
      ))}
    </List>
  );
}

function TextBlock({ block, style }: { block: Block; style: TextStyle }) {
  switch (block.kind) {
    case "heading":
      return <TextHeading block={block} style={style} />;
    case "list":
      return <TextList block={block} style={style} />;
    case "quote":
      return (
        <blockquote className="border-border space-y-3 border-s-2 ps-4">
          <Blocks blocks={block.blocks} style={style} />
        </blockquote>
      );
    case "code":
      return (
        <CodeScroll className="bg-pill rounded-xl">
          <pre className="w-max min-w-full p-4">
            <Text as="code" mono size="label">
              {block.text}
            </Text>
          </pre>
        </CodeScroll>
      );
    case "rule":
      return <hr className="border-line my-2" />;
    case "video":
      return (
        <video
          className="w-full rounded-2xl"
          controls
          muted
          playsInline
          preload="metadata"
          src={block.src}
        />
      );
    default:
      return (
        <Text as="p" className="text-pretty break-words" size={style.size}>
          {written(block.text, style)}
        </Text>
      );
  }
}

function Blocks({ blocks, style }: { blocks: Block[]; style: TextStyle }) {
  return keyed(blocks, (block, key) => (
    <TextBlock
      block={style.isFromOutside ? linkOutsideVideo(block) : block}
      key={key}
      style={style}
    />
  ));
}

const LINE_END = /([^\n])\n(?=[^\n])/g;

interface WrittenTextProps {
  /** Layout only. */
  className?: string;
  headingLevel?: TextStyle["headingLevel"];
  /** Not from the team: pictures on other servers are linked, never loaded. */
  isFromOutside?: boolean;
  /** For words typed in a plain field, where a new line means a new line. */
  keepsLines?: boolean;
  size?: TypeSize;
  text: string;
}

/**
 * What a team or a customer wrote, marks and all. It is in the page the server
 * sends, so it is there with the first paint and nothing has to load an editor.
 */
export function WrittenText({
  className,
  headingLevel = 2,
  isFromOutside = false,
  keepsLines = false,
  size = "body-lg",
  text,
}: WrittenTextProps) {
  const source = keepsLines ? text.replace(LINE_END, "$1  \n") : text;
  return (
    <div className={cn("text-prose flex min-w-0 flex-col gap-4", className)}>
      <Blocks
        blocks={parseBlocks(source)}
        style={{ headingLevel, isFromOutside, size }}
      />
    </div>
  );
}
