import { alignmentOf, imageWidthOf } from "@/lib/image-layout";

/** An image as the document stores it. */
export interface ImageNode {
  attrs: Record<string, unknown>;
  type: { name: string };
}

const textOf = (value: unknown): string =>
  typeof value === "string" ? value : "";

function createErrorNote(): HTMLDivElement {
  const note = document.createElement("div");
  note.classList.add("tiptap-image-error");
  const icon = document.createElement("span");
  icon.classList.add("tiptap-image-error-icon");
  icon.setAttribute("aria-hidden", "true");
  const text = document.createElement("span");
  text.textContent = "Image unavailable";
  note.append(icon, text);
  return note;
}

/** The picture of an image while its text is being written. */
export function createImageFrame({ attrs }: Pick<ImageNode, "attrs">) {
  const dom = document.createElement("div");
  dom.classList.add("tiptap-image-wrapper");
  const img = document.createElement("img");
  img.classList.add("tiptap-image");
  img.decoding = "async";
  img.loading = "lazy";
  const errorNote = createErrorNote();

  const showError = (hasError: boolean) => {
    img.style.display = hasError ? "none" : "block";
    errorNote.style.display = hasError ? "flex" : "none";
    dom.toggleAttribute("data-error", hasError);
  };

  const show = ({ align, alt, src, title, width }: ImageNode["attrs"]) => {
    const alignment = alignmentOf(align);
    dom.setAttribute("data-align", alignment);
    img.setAttribute("data-align", alignment);
    img.alt = textOf(alt);
    img.title = textOf(title);
    const pixels = imageWidthOf(width);
    img.style.width = pixels ? `${pixels}px` : "";
    if (img.getAttribute("src") !== textOf(src)) {
      img.src = textOf(src);
      showError(false);
    }
  };

  img.addEventListener("error", () => showError(true));
  img.addEventListener("load", () => showError(false));
  show(attrs);
  dom.append(img, errorNote);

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
