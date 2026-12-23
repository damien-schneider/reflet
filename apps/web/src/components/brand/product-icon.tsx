import type { ProductIconName } from "@/components/brand/product-icon-shapes";
import { getProductIconDrawing } from "@/components/brand/product-icon-shapes";

const OUTLINE_WIDTH = 1.6;

interface ProductIconProps {
  /** Tints the inside of the drawing: the icon of the page you are on. */
  active?: boolean;
  /** Size only, e.g. "size-4". Without one a control sizes it, else 20px. */
  className?: string;
  name: ProductIconName;
}

/** The product's own icons. Always decorative: the control carries the name. */
export function ProductIcon({
  active = false,
  className,
  name,
}: ProductIconProps) {
  const drawing = getProductIconDrawing(name);

  return (
    <svg
      aria-hidden="true"
      className={className}
      data-active={active ? "true" : undefined}
      fill="none"
      focusable="false"
      height="20"
      viewBox="0 0 20 20"
      width="20"
    >
      {active && drawing.active ? (
        <path
          clipRule={drawing.active.evenOdd ? "evenodd" : undefined}
          d={drawing.active.d}
          data-part="active-fill"
          fill="currentColor"
          fillOpacity="0.14"
          fillRule={drawing.active.evenOdd ? "evenodd" : undefined}
        />
      ) : null}
      {drawing.shapes.map((shape) =>
        shape.solid ? (
          <path
            d={shape.d}
            fill="currentColor"
            fillRule={shape.evenOdd ? "evenodd" : undefined}
            key={shape.d}
          />
        ) : (
          <path
            d={shape.d}
            key={shape.d}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={shape.strokeWidth ?? OUTLINE_WIDTH}
          />
        )
      )}
    </svg>
  );
}
