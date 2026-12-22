export interface AnnotationColor {
  baseColor: string;
  strengthPercent: number;
}

const RED = { baseColor: "#a8432f", strengthPercent: 100 };

/** Enough to tell two marks apart. The picker next to them has every other color. */
export const ANNOTATION_SWATCHES: (AnnotationColor & { name: string })[] = [
  { ...RED, name: "Red" },
  { baseColor: "#e2b33c", name: "Yellow", strengthPercent: 100 },
  { baseColor: "#2c2d27", name: "Black", strengthPercent: 100 },
];

export const DEFAULT_ANNOTATION_COLOR: AnnotationColor = RED;

export function annotationColorHex({
  baseColor,
  strengthPercent,
}: AnnotationColor): string {
  const channels = [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(baseColor.slice(offset, offset + 2), 16);
    return Math.round(255 + ((channel - 255) * strengthPercent) / 100)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}
