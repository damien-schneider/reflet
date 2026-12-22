"use client";

import { Kbd } from "@ctrl-ui/react/ui/kbd";
import { Toolbar, ToolbarButton } from "@ctrl-ui/react/ui/toolbar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import type { Icon } from "@phosphor-icons/react";
import {
  Image,
  ListBullets,
  TextB,
  TextHTwo,
  TextItalic,
  TextStrikethrough,
} from "@phosphor-icons/react";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { LinkTool } from "@/components/ui/tiptap/page/link-tool";
import { useModifierKeyLabel } from "@/hooks/use-modifier-key-label";

type Mark = "bold" | "bulletList" | "heading" | "italic" | "strike";

interface Tool {
  icon: Icon;
  id: Mark;
  label: string;
  /** Pressed with Cmd or Ctrl. */
  letter?: string;
  run: (editor: Editor) => void;
}

const TOOLS: readonly Tool[] = [
  {
    icon: TextHTwo,
    id: "heading",
    label: "Heading",
    run: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    icon: TextB,
    id: "bold",
    letter: "B",
    label: "Bold",
    run: (editor) => editor.chain().focus().toggleBold().run(),
  },
  {
    icon: TextItalic,
    id: "italic",
    letter: "I",
    label: "Italic",
    run: (editor) => editor.chain().focus().toggleItalic().run(),
  },
  {
    icon: TextStrikethrough,
    id: "strike",
    label: "Strikethrough",
    run: (editor) => editor.chain().focus().toggleStrike().run(),
  },
  {
    icon: ListBullets,
    id: "bulletList",
    label: "List",
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
];

const readActive = (editor: Editor): Record<Mark | "link", boolean> => ({
  bold: editor.isActive("bold"),
  bulletList: editor.isActive("bulletList"),
  heading: editor.isActive("heading"),
  italic: editor.isActive("italic"),
  link: editor.isActive("link"),
  strike: editor.isActive("strike"),
});

function ToolButton({
  icon: ToolIcon,
  isPressed,
  label,
  letter,
  onPress,
}: {
  icon: Icon;
  isPressed?: boolean;
  label: string;
  letter?: string;
  onPress: () => void;
}) {
  const modifier = useModifierKeyLabel();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <ToolbarButton
            aria-label={label}
            aria-pressed={isPressed}
            iconOnly
            onClick={onPress}
          >
            <ToolIcon aria-hidden="true" />
          </ToolbarButton>
        }
      />
      <TooltipContent>
        {label}
        {letter ? <Kbd variant="ghost">{`${modifier} ${letter}`}</Kbd> : null}
      </TooltipContent>
    </Tooltip>
  );
}

interface EditorToolsProps {
  /** Layout only. */
  className?: string;
  editor: Editor;
  onImage: () => void;
}

/** The handful of things a text needs. Everything else is behind "/". */
export function EditorTools({ className, editor, onImage }: EditorToolsProps) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => readActive(current),
  });
  return (
    <Toolbar aria-label="Formatting" chrome="embedded" className={className}>
      {TOOLS.map(({ icon, id, label, letter, run }) => (
        <ToolButton
          icon={icon}
          isPressed={active[id]}
          key={id}
          label={label}
          letter={letter}
          onPress={() => run(editor)}
        />
      ))}
      <LinkTool editor={editor} isActive={active.link} />
      <ToolButton icon={Image} label="Image" onPress={onImage} />
    </Toolbar>
  );
}
