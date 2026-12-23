import { mergeAttributes, Node } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { MarkdownWriter } from "@/components/ui/tiptap/editor-markdown";
import { createMediaNote } from "@/components/ui/tiptap/media/media-note";
import { outsideName } from "@/components/written/outside-media";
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

interface VideoOptions {
  /** Whether this address may be asked for at all. */
  mayLoad: (src: string) => boolean;
}

const createPlayer = (src: string): HTMLVideoElement => {
  const video = document.createElement("video");
  video.className = "tiptap-video";
  video.controls = true;
  video.preload = "metadata";
  video.src = src;
  return video;
};

const createHeldBack = (src: string): HTMLElement => {
  const note = createMediaNote();
  note.show(outsideName("Video", src));
  return note.dom;
};

export const VideoExtension = Node.create<VideoOptions>({
  addAttributes() {
    return {
      src: {
        default: null,
        parseHTML: (element) => element.getAttribute("src"),
      },
    };
  },

  addNodeView() {
    return ({ node }) => {
      const { src } = node.attrs;
      const address = typeof src === "string" ? src : "";
      return {
        dom: this.options.mayLoad(address)
          ? createPlayer(address)
          : createHeldBack(address),
      };
    };
  },

  addOptions() {
    return { mayLoad: () => true };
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
