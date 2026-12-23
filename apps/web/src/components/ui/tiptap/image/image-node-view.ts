import type { NodeViewRendererProps } from "@tiptap/core";
import { createImageFrame } from "@/components/ui/tiptap/image/image-frame";
import { addResizeHandles } from "@/components/ui/tiptap/image/image-resize";

/** An image in the editor. Its corners resize it. */
export function createImageNodeView({
  editor,
  getPos,
  mayLoad,
  node,
}: Pick<NodeViewRendererProps, "editor" | "getPos" | "node"> & {
  mayLoad: (src: string) => boolean;
}) {
  const { dom, img, update } = createImageFrame({ attrs: node.attrs, mayLoad });

  if (editor.isEditable) {
    addResizeHandles({
      dom,
      img,
      onResized: (width) => {
        const position = getPos();
        if (position !== undefined) {
          editor
            .chain()
            .focus()
            .setNodeSelection(position)
            .updateAttributes("image", { width })
            .run();
        }
      },
    });
    // A tap on an image must not open the keyboard of a phone.
    img.addEventListener("touchend", (event) => event.preventDefault());
  }

  return { dom, update };
}
