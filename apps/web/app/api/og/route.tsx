import type { NextRequest } from "next/server";
import { renderHomepageOg } from "./og-homepage";
import { renderPageOg } from "./og-page";

export const runtime = "edge";

export function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title");
  return title
    ? renderPageOg({
        description: searchParams.get("description") ?? "",
        title,
      })
    : renderHomepageOg();
}
