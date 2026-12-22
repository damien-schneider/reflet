export type ImageAlignment = "center" | "left" | "right";

export interface ImageLayout {
  align: ImageAlignment;
  /** In pixels. Nothing: as wide as the picture is. */
  width: number | null;
}

export const alignmentOf = (value: unknown): ImageAlignment =>
  value === "left" || value === "right" ? value : "center";

export const imageWidthOf = (value: unknown): number | null => {
  const width = Number(value);
  return width > 0 ? width : null;
};

/**
 * Markdown has no words for the size and the side of an image, so they travel
 * in the fragment of its address: a reader that does not know them shows the
 * same picture.
 */
export const withImageLayout = (
  src: string,
  { align, width }: ImageLayout
): string => {
  const layout = new URLSearchParams();
  if (align !== "center") {
    layout.set("align", align);
  }
  if (width !== null) {
    layout.set("width", String(Math.round(width)));
  }
  return layout.size > 0 ? `${src}#${layout}` : src;
};

const LAYOUT = /#((?:align|width)=[^#]*)$/;

export const readImageLayout = (
  address: string
): ImageLayout & { src: string } => {
  const fragment = LAYOUT.exec(address);
  const layout = new URLSearchParams(fragment?.[1]);
  return {
    align: alignmentOf(layout.get("align")),
    src: fragment ? address.slice(0, fragment.index) : address,
    width: imageWidthOf(layout.get("width")),
  };
};
