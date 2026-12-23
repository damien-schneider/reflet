import { drawStillCrowd } from "@/features/homepage/components/hero/crowd/paint/still-crowd";

/** Drawn once at build time, and only fetched by browsers without JavaScript. */
export const dynamic = "force-static";

export function GET() {
  return new Response(drawStillCrowd(), {
    headers: { "Content-Type": "image/svg+xml" },
  });
}
