"use client";

import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { ToolbarButton } from "@ctrl-ui/react/ui/toolbar";
import { LinkSimple } from "@phosphor-icons/react";
import type { Editor } from "@tiptap/react";
import { useState } from "react";

const PROTOCOL = /^[a-z][a-z\d+.-]*:/i;
/** An anchor or a page of the same site. */
const LOCAL = /^[/#]/;

/** People type "acme.com"; a link needs to know it is on the web. */
export const toLinkHref = (value: string): string => {
  const href = value.trim();
  return href === "" || PROTOCOL.test(href) || LOCAL.test(href)
    ? href
    : `https://${href}`;
};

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

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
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
      <PopoverTrigger
        render={
          <ToolbarButton aria-label="Link" aria-pressed={isActive} iconOnly>
            <LinkSimple aria-hidden="true" />
          </ToolbarButton>
        }
      />
      <PopoverContent
        align="start"
        className="w-80 max-w-(--available-width)"
        padding="sm"
      >
        <form className="flex items-center gap-1.5" onSubmit={handleSubmit}>
          <Input
            aria-label="Address of the link"
            className="flex-1"
            inputMode="url"
            onChange={(event) => setValue(event.target.value)}
            placeholder="acme.com/docs"
            value={value}
          />
          <Button disabled={!href} type="submit" variant="surface">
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
