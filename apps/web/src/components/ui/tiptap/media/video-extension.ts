import { mergeAttributes, Node } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { MarkdownWriter } from "@/components/ui/tiptap/editor-markdown";
import { isVideoHref } from "@/components/written/safe-href";

const serializeVideo = (state: MarkdownWriter, node: ProseMirrorNode): void => {
  const { src } = node.attrs;
  if (!isVideoHref(src)) {
    return;
  }
  const escapedSrc = src
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  state.write(
    `<video src="${escapedSrc}" controls class="tiptap-video" preload="metadata"></video>`
  );
  state.closeBlock(node);
};

export const VideoExtension = Node.create({
  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: (element) => element.getAttribute("src"),
      },
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize: serializeVideo,
      },
    };
  },

  atom: true,
  draggable: true,
  group: "block",
  name: "video",

  parseHTML() {
    return [
      {
        getAttrs: (element) =>
          isVideoHref(element.getAttribute("src")) ? null : false,
        tag: "video[src]",
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "video",
      mergeAttributes(
        { class: "tiptap-video", controls: "", preload: "metadata" },
        HTMLAttributes
      ),
    ];
  },
});
