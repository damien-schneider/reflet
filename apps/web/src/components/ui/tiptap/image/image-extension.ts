import TiptapImage from "@tiptap/extension-image";
import type { Node } from "@tiptap/pm/model";
import type { MarkdownWriter } from "@/components/ui/tiptap/editor-markdown";
import {
  alignmentOf,
  imageWidthOf,
  readImageLayout,
  withImageLayout,
} from "@/lib/image-layout";

const layoutOf = (element: Element) =>
  readImageLayout(element.getAttribute("src") ?? "");

/** The size and the side go into the address, or the text would lose them. */
const serializeImage = (state: MarkdownWriter, node: Node): void => {
  const { align, alt, src, title, width } = node.attrs;
  const address = withImageLayout(src ?? "", {
    align: alignmentOf(align),
    width: imageWidthOf(width),
  }).replaceAll(/[()]/g, String.raw`\$&`);
  const hint = title ? ` "${title.replaceAll('"', String.raw`\"`)}"` : "";
  state.write(`![${state.esc(alt ?? "")}](${address}${hint})`);
  state.closeBlock(node);
};

export const ImageExtension = TiptapImage.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      align: {
        default: "center",
        parseHTML: (element) =>
          element.getAttribute("data-align") ?? layoutOf(element).align,
        renderHTML: (attributes) => ({ "data-align": attributes.align }),
      },
      height: { default: null },
      src: { default: null, parseHTML: (element) => layoutOf(element).src },
      width: {
        default: null,
        parseHTML: (element) =>
          imageWidthOf(element.getAttribute("width")) ??
          layoutOf(element).width,
      },
    };
  },

  addStorage() {
    return { markdown: { parse: {}, serialize: serializeImage } };
  },
});
