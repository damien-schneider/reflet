import type { HttpRouter, PublicHttpAction } from "convex/server";
import { corsOptionsHandler } from "./responses";

export interface ApiEndpoint {
  handler: PublicHttpAction;
  method: "GET" | "POST";
  path: string;
}

/** Registers every endpoint, and the preflight a browser sends to its path. */
export function registerEndpoints(
  http: HttpRouter,
  endpoints: readonly ApiEndpoint[]
): void {
  for (const endpoint of endpoints) {
    http.route(endpoint);
  }
  for (const path of new Set(endpoints.map((endpoint) => endpoint.path))) {
    http.route({ handler: corsOptionsHandler(), method: "OPTIONS", path });
  }
}
