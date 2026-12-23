"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { LinkSimple } from "@phosphor-icons/react";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { toLinkHref } from "@/components/ui/tiptap/page/link-href";
import { ToolButton } from "@/components/ui/tiptap/page/tool-button";
import { submitWith } from "@/lib/submit-with";

const currentHref = (editor: Editor): string => {
  const { href } = editor.getAttributes("link");
  return typeof href === "string" ? href : "";
};

/** Without selected words the address itself becomes the text. */
function setLink(editor: Editor, href: string) {
  const chain = editor.chain().focus().extendMarkRange("link");
  if (editor.state.selection.empty && !editor.isActive("link")) {
    chain
      .insertContent({
        marks: [{ attrs: { href }, type: "link" }],
        text: href,
        type: "text",
      })
      .run();
    return;
  }
  chain.setLink({ href }).run();
}

interface LinkToolProps {
  editor: Editor;
  isActive: boolean;
}

export function LinkTool({ editor, isActive }: LinkToolProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [value, setValue] = useState("");
  const href = toLinkHref(value);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setValue(currentHref(editor));
    }
    setIsOpen(nextOpen);
  };

  const handleSubmit = () => {
    if (href) {
      setLink(editor, href);
      setIsOpen(false);
    }
  };

  const handleRemove = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setIsOpen(false);
  };

  return (
    <Popover onOpenChange={handleOpenChange} open={isOpen}>
      <ToolButton
        icon={LinkSimple}
        isPressed={isActive}
        label="Link"
        trigger={<PopoverTrigger />}
      />
      <PopoverContent
        align="start"
        className="w-80 max-w-(--available-width)"
        padding="sm"
      >
        <form
          className="flex items-center gap-1.5"
          onSubmit={submitWith(handleSubmit)}
        >
          <Input
            aria-label="Address of the link"
            className="flex-1"
            inputMode="url"
            onChange={(event) => setValue(event.target.value)}
            placeholder="acme.com/docs"
            value={value}
          />
          <Button
            disabled={!href}
            focusableWhenDisabled
            type="submit"
            variant="surface"
          >
            Link
          </Button>
          {isActive ? (
            <Button onClick={handleRemove} type="button" variant="ghost">
              Remove
            </Button>
          ) : null}
        </form>
      </PopoverContent>
    </Popover>
  );
}
