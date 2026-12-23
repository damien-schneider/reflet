import type { MetadataRoute } from "next";
import { LIGHT_GROUND } from "@/lib/color-utils";
import { SITE_NAME } from "@/lib/page-title";
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE } from "@/lib/seo-config";

const icon = (size: number, purpose: "any" | "maskable") => ({
  purpose,
  sizes: `${size}x${size}`,
  src: `/web-app-manifest-${size}x${size}.png`,
  type: "image/png",
});

export default function manifest(): MetadataRoute.Manifest {
  return {
    background_color: LIGHT_GROUND,
    categories: ["business", "productivity"],
    description: DEFAULT_DESCRIPTION,
    display: "standalone",
    icons: [
      icon(192, "any"),
      icon(512, "any"),
      icon(192, "maskable"),
      icon(512, "maskable"),
    ],
    name: DEFAULT_TITLE,
    short_name: SITE_NAME,
    start_url: "/dashboard",
    theme_color: LIGHT_GROUND,
  };
}
