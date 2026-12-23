/** Stands where a picture or a video would be, and says why it is not there. */
export function createMediaNote() {
  const dom = document.createElement("div");
  dom.classList.add("tiptap-image-error");
  const icon = document.createElement("span");
  icon.classList.add("tiptap-image-error-icon");
  icon.setAttribute("aria-hidden", "true");
  const words = document.createElement("span");
  dom.append(icon, words);

  return {
    dom,
    /** Null takes the note away. */
    show: (text: string | null): void => {
      dom.style.display = text === null ? "none" : "flex";
      words.textContent = text ?? "";
    },
  };
}
