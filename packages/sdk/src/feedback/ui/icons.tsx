import type { ReactNode } from "react";

/** Lines of one weight at every size. `grid` is the box the path was drawn on. */
export function Svg({
  children,
  className,
  grid = 24,
  size = 16,
}: {
  children: ReactNode;
  className?: string;
  grid?: number;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={grid / 16}
      viewBox={`0 0 ${grid} ${grid}`}
      width={size}
    >
      {children}
    </svg>
  );
}

export function LightbulbIcon() {
  return (
    <Svg grid={256} size={18}>
      <path d="M88 232h80M208 104a79.9 79.9 0 0 1-30.6 62.9A24.3 24.3 0 0 0 168 186v6a8 8 0 0 1-8 8H96a8 8 0 0 1-8-8v-6a24.1 24.1 0 0 0-9.3-19A79.9 79.9 0 0 1 48 104.5 80 80 0 1 1 208 104ZM136 56c20 3.4 36.6 20 40 40" />
    </Svg>
  );
}

export function ImageIcon() {
  return (
    <Svg grid={256}>
      <rect height="160" rx="8" width="192" x="32" y="48" />
      <path d="m32 168 50.3-50.3a8 8 0 0 1 11.3 0L184 208M147.3 171.3l24.4-24.3a8 8 0 0 1 11.3 0l41 41M160 100h.1" />
    </Svg>
  );
}

export function ImageOffIcon() {
  return (
    <Svg grid={256}>
      <path d="m48 40 160 176M88 48h128a8 8 0 0 1 8 8v128M52 48H40a8 8 0 0 0-8 8v144a8 8 0 0 0 8 8h160M32 168l50.3-50.3a8 8 0 0 1 11.3 0L184 208" />
    </Svg>
  );
}

export function MailIcon() {
  return (
    <Svg grid={256}>
      <path d="M32 56h192v136a8 8 0 0 1-8 8H40a8 8 0 0 1-8-8Zm192 0-96 88-96-88" />
    </Svg>
  );
}

export function EraserIcon() {
  return (
    <Svg grid={256}>
      <path d="M216 216H91.9l-50.2-50.2a16 16 0 0 1 0-22.6l93.5-93.5a16 16 0 0 1 22.6 0l45.2 45.2a16 16 0 0 1 0 22.6L104.5 216M93.7 91.1l67.6 67.9" />
    </Svg>
  );
}

/** Hides a part of the screenshot. */
export function EyeOffIcon() {
  return (
    <Svg grid={256}>
      <path d="m48 40 160 176M154.9 157.6A40 40 0 1 1 101 98.5M74 68.6C33.2 89.2 16 128 16 128s32 72 112 72a117.9 117.9 0 0 0 54.1-12.6M208.6 169.3C230.4 149.6 240 128 240 128s-32-72-112-72a126 126 0 0 0-20.8 1.7M135.5 88.7a40 40 0 0 1 32.3 35.5" />
    </Svg>
  );
}

export function CloseIcon() {
  return (
    <Svg>
      <path d="M18 6 6 18M6 6l12 12" />
    </Svg>
  );
}

export function CameraIcon() {
  return (
    <Svg>
      <path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h2.2l1.2-2h8.2l1.2 2h2.2A1.5 1.5 0 0 1 21 8.5v9A1.5 1.5 0 0 1 19.5 19h-15A1.5 1.5 0 0 1 3 17.5z" />
      <circle cx="12" cy="13" r="3.2" />
    </Svg>
  );
}

export function PencilIcon() {
  return (
    <Svg>
      <path d="M16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1 1-4z" />
    </Svg>
  );
}

export function TargetIcon() {
  return (
    <Svg>
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
      <circle cx="12" cy="12" r="5" />
    </Svg>
  );
}

export function TrashIcon() {
  return (
    <Svg>
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v5M14 11v5" />
    </Svg>
  );
}

export function ArrowIcon() {
  return (
    <Svg>
      <path d="M5 19 19 5M11 5h8v8" />
    </Svg>
  );
}

export function ArrowLeftIcon() {
  return (
    <Svg>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </Svg>
  );
}

export function UndoIcon() {
  return (
    <Svg>
      <path d="M4 9h11a5 5 0 0 1 0 10h-5M4 9l4-4M4 9l4 4" />
    </Svg>
  );
}

export function CodeIcon() {
  return (
    <Svg>
      <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />
    </Svg>
  );
}

export function CopyIcon() {
  return (
    <Svg>
      <rect height="12" rx="2" width="12" x="9" y="9" />
      <path d="M15 9V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h4" />
    </Svg>
  );
}

export function CheckIcon({ size = 28 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      viewBox="0 0 24 24"
      width={size}
    >
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

export function GripIcon() {
  return (
    <Svg>
      <path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" />
    </Svg>
  );
}
export function MinusIcon() {
  return (
    <Svg>
      <path d="M5 12h14" />
    </Svg>
  );
}
export function MoreIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="currentColor"
      height="16"
      viewBox="0 0 16 16"
      width="16"
    >
      <path d="M3 9.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm5 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm5 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z" />
    </svg>
  );
}

export function ChevronDownIcon() {
  return (
    <Svg>
      <path d="m7 10 5 5 5-5" />
    </Svg>
  );
}

export function SquareIcon() {
  return (
    <Svg>
      <rect height="14" rx="2" width="14" x="5" y="5" />
    </Svg>
  );
}
export function TextIcon() {
  return (
    <Svg>
      <path d="M5 6V4h14v2M12 4v16M8 20h8" />
    </Svg>
  );
}
export function SpotlightIcon() {
  return (
    <Svg>
      <path d="M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4" />
      <rect height="8" rx="1" width="8" x="8" y="8" />
    </Svg>
  );
}
export function HighlightIcon() {
  return (
    <Svg>
      <path d="M4 19h16M8 15l8-11 4 3-8 11-4-3ZM7 15l-2 3" />
    </Svg>
  );
}
