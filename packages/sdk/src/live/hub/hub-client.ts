import { sessionApiErrorSchema } from "../../sessions/protocol";
import type { LiveHubFeed, LiveHubHealth } from "../protocol";
import {
  LIVE_HUB_ENDPOINTS,
  liveHubAddress,
  liveHubFeedSchema,
  liveHubHealthSchema,
} from "../protocol";
import type { LiveHubFile } from "./hub-file";
import { readLiveHubFile } from "./hub-file";

const HEALTH_TIMEOUT_MS = 2000;
const FEED_TIMEOUT_MS = 10_000;

export async function fetchHubHealth(
  file: LiveHubFile
): Promise<LiveHubHealth | null> {
  try {
    const response = await fetch(
      `${liveHubAddress(file.port)}${LIVE_HUB_ENDPOINTS.health}`,
      {
        signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS),
      }
    );
    if (!response.ok) {
      return null;
    }
    const parsed = liveHubHealthSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function refusalOf(response: Response): Promise<string> {
  const body: unknown = await response.json().catch(() => null);
  const failure = sessionApiErrorSchema.safeParse(body);
  return failure.success
    ? failure.data.error
    : `Reflet Live answered ${response.status}.`;
}

export async function fetchHubFeed(): Promise<LiveHubFeed | null> {
  const file = await readLiveHubFile();
  if (!file) {
    return null;
  }
  let response: Response;
  try {
    response = await fetch(
      `${liveHubAddress(file.port)}${LIVE_HUB_ENDPOINTS.feed}`,
      {
        headers: { authorization: `Bearer ${file.secret}` },
        signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
      }
    );
  } catch {
    return null;
  }
  if (!response.ok) {
    throw new Error(await refusalOf(response));
  }
  return liveHubFeedSchema.parse(await response.json());
}
