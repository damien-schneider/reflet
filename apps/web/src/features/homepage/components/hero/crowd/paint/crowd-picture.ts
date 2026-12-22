import {
  PERSON_MARK,
  SHOULDER_PATH,
} from "@/components/brand/person-mark-geometry";
import { participantOrder } from "@/features/homepage/components/hero/crowd/crowd-choreography";
import type { Person } from "@/features/homepage/components/hero/crowd/crowd-lattice";
import type { Point } from "@/features/homepage/components/hero/crowd/crowd-zones";

export type CrowdInk = "asker" | "dark" | "head" | "light" | "mid" | "told";

/** The light theme: nobody can choose another one where these are shown. */
export const CROWD_INKS = {
  asker: "#d9a441",
  dark: "#3c3c30",
  head: "#3c3c30",
  light: "#cfcec8",
  mid: "#a3a49c",
  told: "#59724b",
} as const satisfies Record<CrowdInk, string>;

interface CrowdPicture {
  asker: Point;
  /** Colour of the one who asks. Left out when the page draws them itself. */
  askerInk?: CrowdInk;
  headRadius: number;
  height: number;
  people: readonly Person[];
  /** CSS for the classes `head`, `light`, `mid`, `dark`, `told`, `asker`. */
  style: string;
  /** The nearest people who asked for the same. */
  told?: number;
  width: number;
}

export function inkStyle(inks: Record<CrowdInk, string>) {
  return Object.entries(inks)
    .map(([ink, color]) =>
      ink === "head" ? `.head{fill:${color}}` : `.${ink}{stroke:${color}}`
    )
    .join("");
}

/** The asker and the ring of their request, next to everybody else. */
const ASKER_SCALE = 1.42;
const RING_SCALE = 7.4;

const round = (value: number) => Number(value.toFixed(1));

function personMark({ x, y }: Point, facing: number, scale: number) {
  const turn = Math.round((facing * 180) / Math.PI + 90);
  return `<use href="#p" transform="translate(${round(x)} ${round(y)})rotate(${turn})scale(${scale.toFixed(2)})"/>`;
}

/**
 * The crowd as an SVG file, for whoever cannot run the canvas: link previews
 * and visitors without JavaScript.
 */
export function drawCrowd({
  asker,
  askerInk,
  headRadius,
  height,
  people,
  style,
  told = 0,
  width,
}: CrowdPicture) {
  const agreeing = new Set(
    participantOrder(people, { participants: told, recruits: [] }, null)
  );
  const groups = new Map<CrowdInk, string>();
  for (const person of people) {
    const ink = agreeing.has(person.id) ? "told" : person.tone;
    const mark = personMark(
      person,
      person.bearing + person.lean,
      headRadius * person.size
    );
    groups.set(ink, (groups.get(ink) ?? "") + mark);
  }
  if (askerInk) {
    groups.set(
      askerInk,
      `${groups.get(askerInk) ?? ""}${personMark(asker, Math.PI / 2, headRadius * ASKER_SCALE)}<circle cx="${asker.x}" cy="${asker.y}" r="${round(headRadius * RING_SCALE)}" fill="none" stroke-width="${round(headRadius * 0.6)}"/>`
    );
  }
  const body = [...groups]
    .map(([ink, marks]) => `<g class="${ink}">${marks}</g>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><style>${style}</style><defs><g id="p"><path d="${SHOULDER_PATH}" fill="none" stroke-width="${PERSON_MARK.shoulderWidth}" stroke-linecap="round"/><circle class="head" stroke="none" cy="${-PERSON_MARK.headOffset}" r="${PERSON_MARK.headRadius}"/></g></defs>${body}</svg>
`;
}
