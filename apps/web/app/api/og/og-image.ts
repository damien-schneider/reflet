import { ImageResponse } from "next/og";
import type { ReactElement } from "react";
import { OG_SIZE } from "./og-theme";

type OgFonts = NonNullable<
  NonNullable<ConstructorParameters<typeof ImageResponse>[1]>["fonts"]
>;

const loadFont = async (url: URL): Promise<ArrayBuffer> => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Font answered ${response.status}`);
  }
  return response.arrayBuffer();
};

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

async function loadOgFonts(): Promise<OgFonts> {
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

/** Draws a link preview as the picture that sites ask for. */
export const ogImage = async (preview: ReactElement) =>
  new ImageResponse(preview, { ...OG_SIZE, fonts: await loadOgFonts() });
