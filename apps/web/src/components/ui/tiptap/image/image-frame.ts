import { createMediaNote } from "@/components/ui/tiptap/media/media-note";
import { outsideName } from "@/components/written/outside-media";
import { alignmentOf, imageWidthOf } from "@/lib/image-layout";

/** An image as the document stores it. */
export interface ImageNode {
  attrs: Record<string, unknown>;
  type: { name: string };
}

const textOf = (value: unknown): string =>
  typeof value === "string" ? value : "";

interface ImageFrameOptions extends Pick<ImageNode, "attrs"> {
  /** Whether this address may be asked for at all. */
  mayLoad: (src: string) => boolean;
}

/** The picture of an image while its text is being written. */
export function createImageFrame({ attrs, mayLoad }: ImageFrameOptions) {
  const dom = document.createElement("div");
  dom.classList.add("tiptap-image-wrapper");
  const img = document.createElement("img");
  img.classList.add("tiptap-image");
  img.decoding = "async";
  img.loading = "lazy";
  const note = createMediaNote();

  const showNote = (text: string | null) => {
    img.style.display = text === null ? "block" : "none";
    note.show(text);
    dom.toggleAttribute("data-error", text !== null);
  };

  const show = ({ align, alt, src, title, width }: ImageNode["attrs"]) => {
    const alignment = alignmentOf(align);
    dom.setAttribute("data-align", alignment);
    img.setAttribute("data-align", alignment);
    img.alt = textOf(alt);
    img.title = textOf(title);
    const pixels = imageWidthOf(width);
    img.style.width = pixels ? `${pixels}px` : "";
    const address = textOf(src);
    if (!mayLoad(address)) {
      img.removeAttribute("src");
      showNote(outsideName(img.alt || "Picture", address));
    } else if (img.getAttribute("src") !== address) {
      img.src = address;
      showNote(null);
    }
  };

  img.addEventListener("error", () => showNote("Image unavailable"));
  img.addEventListener("load", () => showNote(null));
  show(attrs);
  dom.append(img, note.dom);

  return {
    dom,
    img,
    update: (node: ImageNode): boolean => {
      if (node.type.name !== "image") {
        return false;
      }
      show(node.attrs);
      return true;
    },
  };
}
