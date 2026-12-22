import type { AnnotationColor } from "./color-value";
import { ANNOTATION_SWATCHES } from "./color-value";

export function ColorSwatches({
  onChange,
  selection,
}: {
  onChange: (color: AnnotationColor) => void;
  selection: AnnotationColor;
}) {
  return ANNOTATION_SWATCHES.map(({ baseColor, name, strengthPercent }) => (
    <button
      aria-label={name}
      aria-pressed={
        selection.baseColor === baseColor &&
        selection.strengthPercent === strengthPercent
      }
      className="swatch"
      key={baseColor}
      onClick={() => onChange({ baseColor, strengthPercent })}
      title={name}
      type="button"
    >
      <svg aria-hidden="true" height="12" viewBox="0 0 12 12" width="12">
        <circle cx="6" cy="6" fill={baseColor} r="5.5" />
      </svg>
    </button>
  ));
}
