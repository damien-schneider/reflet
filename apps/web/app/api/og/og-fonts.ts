import type { ImageResponse } from "next/og";

export type OgFonts = NonNullable<
  NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"]
>;

const loadFont = (url: URL) => fetch(url).then((res) => res.arrayBuffer());

const regularFont = loadFont(
  new URL(
    "../../../fonts/instrument-sans/InstrumentSans-400.ttf",
    import.meta.url
  )
);
const mediumFont = loadFont(
  new URL(
    "../../../fonts/instrument-sans/InstrumentSans-500.ttf",
    import.meta.url
  )
);
const semiboldFont = loadFont(
  new URL(
    "../../../fonts/instrument-sans/InstrumentSans-600.ttf",
    import.meta.url
  )
);

export const OG_FONT_FAMILY = "Instrument Sans";

export async function loadOgFonts(): Promise<OgFonts> {
  const [regular, medium, semibold] = await Promise.all([
    regularFont,
    mediumFont,
    semiboldFont,
  ]);
  return [
    { data: regular, name: OG_FONT_FAMILY, style: "normal", weight: 400 },
    { data: medium, name: OG_FONT_FAMILY, style: "normal", weight: 500 },
    { data: semibold, name: OG_FONT_FAMILY, style: "normal", weight: 600 },
  ];
}
