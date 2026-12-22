import type { ReportTarget } from "@/features/homepage/components/report/report-targets";
import { SCREENSHOT_VIEW_BOX } from "@/features/homepage/components/report/report-targets";

/** One quick turn of a pen round a circle of radius 1: it passes its start. */
const PEN_START = [-0.52, -1.04] as const;
const PEN_CURVES = [
  [0.2, -1.14, 1.02, -0.74, 1, -0.02],
  [1.02, 0.66, 0.3, 0.98, -0.2, 0.96],
  [-0.82, 0.94, -1.05, 0.42, -0.98, -0.1],
  [-0.92, -0.6, -0.55, -0.92, 0.05, -0.98],
] as const;

export function penPath({ height, width, x, y }: ReportTarget["mark"]) {
  const place = (values: readonly number[]) =>
    values
      .map((value, index) =>
        (index % 2 === 0 ? x + value * width : y + value * height).toFixed(1)
      )
      .join(" ");
  return `M${place(PEN_START)}${PEN_CURVES.map((curve) => `C${place(curve)}`).join("")}`;
}

/** Redraws itself whenever another element is picked. */
export function DrawnCircle({ mark }: { mark: ReportTarget["mark"] }) {
  const path = penPath(mark);
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
      viewBox={SCREENSHOT_VIEW_BOX}
    >
      <path
        className="stroke-down fill-none transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] [stroke-dasharray:1] [stroke-dashoffset:0] motion-reduce:transition-none starting:[stroke-dashoffset:1]"
        d={path}
        key={path}
        pathLength="1"
        strokeLinecap="round"
        strokeWidth="3"
      />
    </svg>
  );
}
