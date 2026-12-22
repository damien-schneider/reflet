interface ProductIconShape {
  d: string;
  evenOdd?: boolean;
  /** Solid shapes are the accent of a drawing; the rest are 1.6 outlines. */
  solid?: boolean;
  strokeWidth?: number;
}

interface ProductIconDrawing {
  /** The area tinted behind the outline when the icon marks the current page. */
  active: ProductIconShape | null;
  shapes: readonly ProductIconShape[];
}

const LENS = "M8.75 3.5a5.25 5.25 0 1 1 0 10.5 5.25 5.25 0 1 1 0-10.5z";
const BULB =
  "M7.6 13.2c-1.6-1-2.8-2.8-2.8-4.9a5.2 5.2 0 0 1 10.4 0c0 2.1-1.2 3.9-2.8 4.9v1.3h-4.8z";
const MAP =
  "M3 5.25l4.4-1.85 5.2 1.85 4.4-1.85v11.35l-4.4 1.85-5.2-1.85-4.4 1.85z";
const RELEASE_RING = "M5 11a6 6 0 1 0 12 0 6 6 0 1 0-12 0z";
const STATUS_RING = "M9.4 10a4.6 4.6 0 1 0 9.2 0 4.6 4.6 0 1 0-9.2 0z";
const WINDOW =
  "M5.5 3.75h9a2.25 2.25 0 0 1 2.25 2.25v8a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-8a2.25 2.25 0 0 1 2.25-2.25z";
const GEAR =
  "M8.14 4.61l0.41-2.07 2.9 0 0.41 2.07a5.7 5.7 0 0 1 1.88 1.09l2-0.69 1.45 2.52-1.59 1.38a5.7 5.7 0 0 1 0 2.18l1.59 1.38-1.45 2.52-2-0.69a5.7 5.7 0 0 1-1.88 1.09l-0.41 2.07-2.9 0-0.41-2.07a5.7 5.7 0 0 1-1.88-1.09l-2 0.69-1.45-2.52 1.59-1.38a5.7 5.7 0 0 1 0-2.18l-1.59-1.38 1.45-2.52 2 0.69a5.7 5.7 0 0 1 1.88-1.09z";
const BELL =
  "M10 2.75a4.85 4.85 0 0 0-4.85 4.85v2.55l-1.4 2.6a0.6 0.6 0 0 0 0.53 0.9h11.44a0.6 0.6 0 0 0 0.53-0.9l-1.4-2.6v-2.55a4.85 4.85 0 0 0-4.85-4.85z";
const PEOPLE_SHOULDERS = "M2.5 16.25a5.25 5.25 0 0 1 10.5 0z";

/** Path data taken from the design file, on a 20 by 20 grid. */
const PRODUCT_ICON_DRAWINGS = {
  changelog: {
    active: { d: RELEASE_RING },
    shapes: [
      {
        d: "M4.5 2q0.5 2 2.5 2.5-2 0.5-2.5 2.5-0.5-2-2.5-2.5 2-0.5 2.5-2.5z",
        solid: true,
      },
      { d: RELEASE_RING },
      { d: "M8.6 11.1l1.6 1.6 3.2-3.2" },
    ],
  },
  customers: {
    active: { d: PEOPLE_SHOULDERS },
    shapes: [
      { d: "M7.75 3.5a2.75 2.75 0 1 1 0 5.5 2.75 2.75 0 1 1 0-5.5z" },
      { d: PEOPLE_SHOULDERS },
      {
        d: "M14.25 5.25a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 1 1 0-3.8z",
        solid: true,
      },
      { d: "M14.6 11.6a4.1 4.1 0 0 1 3 3.95" },
    ],
  },
  developers: {
    active: { d: WINDOW },
    shapes: [
      { d: WINDOW },
      { d: "M7 8.25l2.25 1.75-2.25 1.75" },
      {
        d: "M11.6 10.5h2a0.6 0.6 0 0 1 0.6 0.6v1.3a0.6 0.6 0 0 1-0.6 0.6h-2a0.6 0.6 0 0 1-0.6-0.6v-1.3a0.6 0.6 0 0 1 0.6-0.6z",
        solid: true,
      },
    ],
  },
  draft: {
    active: null,
    shapes: [
      {
        d: "M10 1.5c0.8 5.5 3 7.7 8.5 8.5-5.5 0.8-7.7 3-8.5 8.5-0.8-5.5-3-7.7-8.5-8.5 5.5-0.8 7.7-3 8.5-8.5z m-2.3 8.5a2.3 2.3 0 1 0 4.6 0 2.3 2.3 0 1 0-4.6 0z",
        evenOdd: true,
        solid: true,
      },
    ],
  },
  feedback: {
    active: { d: BULB },
    shapes: [
      { d: BULB },
      {
        d: "M7.6 15.4h4.8v0.85a1.75 1.75 0 0 1-1.75 1.75h-1.3a1.75 1.75 0 0 1-1.75-1.75z",
        solid: true,
      },
    ],
  },
  inbox: {
    active: { d: "M7 3.5h6a4 4 0 0 1 4 4v3.5h-14v-3.5a4 4 0 0 1 4-4z" },
    shapes: [
      {
        d: "M7 3.5h6a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z",
      },
      { d: "M3 11h3.5l1.25 2h4.5l1.25-2h3.5" },
      {
        d: "M8.25 6.25h3.5a1 1 0 0 1 1 1v0.5a1 1 0 0 1-1 1h-3.5a1 1 0 0 1-1-1v-0.5a1 1 0 0 1 1-1z",
        solid: true,
      },
    ],
  },
  notifications: {
    active: { d: BELL },
    shapes: [
      { d: BELL },
      { d: "M7.7 15.5h4.6a2.3 2.3 0 0 1-4.6 0z", solid: true },
    ],
  },
  roadmap: {
    active: { d: MAP },
    shapes: [
      { d: MAP },
      {
        d: "M10 8.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3z",
        solid: true,
      },
      { d: "M7.4 3.4v11.35" },
      { d: "M12.6 5.25v11.35" },
    ],
  },
  search: {
    active: { d: LENS },
    shapes: [{ d: LENS }, { d: "M13.1 13.1l3.4 3.4", strokeWidth: 3.2 }],
  },
  send: {
    active: null,
    shapes: [
      {
        d: "M17.4 2.6l-14.8 6 6.2 2.6 2.6 6.2z",
        strokeWidth: 1.3,
      },
      { d: "M8.8 11.2l8.6-8.6-6 14.8z", solid: true },
    ],
  },
  settings: {
    active: {
      d: `${GEAR} m1.86 2.99a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 1 1 0-4.8z`,
      evenOdd: true,
    },
    shapes: [
      { d: GEAR },
      { d: "M10 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5z", solid: true },
    ],
  },
  status: {
    active: { d: STATUS_RING },
    shapes: [
      { d: STATUS_RING },
      {
        d: "M1.3 10a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0z m3.8 0a1.3 1.3 0 1 0 2.6 0 1.3 1.3 0 1 0-2.6 0z m6.9 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0z",
        solid: true,
      },
    ],
  },
  surveys: {
    active: {
      d: "M6.5 4.5h7a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3z",
    },
    shapes: [
      {
        d: "M7 4.5h-0.5a3 3 0 0 0-3 3v7a3 3 0 0 0 3 3h7a3 3 0 0 0 3-3v-7a3 3 0 0 0-3-3h-0.5",
      },
      {
        d: "M8 2.25h4a1.25 1.25 0 0 1 1.25 1.25v1.75a1.25 1.25 0 0 1-1.25 1.25h-4a1.25 1.25 0 0 1-1.25-1.25v-1.75a1.25 1.25 0 0 1 1.25-1.25z",
        solid: true,
      },
      { d: "M7.5 11.75l1.75 1.75 3.5-3.5" },
    ],
  },
} as const satisfies Record<string, ProductIconDrawing>;

export type ProductIconName = keyof typeof PRODUCT_ICON_DRAWINGS;

export function getProductIconDrawing(
  name: ProductIconName
): ProductIconDrawing {
  return PRODUCT_ICON_DRAWINGS[name];
}
