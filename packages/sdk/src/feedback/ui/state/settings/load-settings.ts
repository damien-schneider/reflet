import { createRequest } from "@reflet/widget-core/api/client";
import type { ConfigAnswer } from "@reflet/widget-core/api/widget-config";
import { loadWidgetConfig } from "@reflet/widget-core/api/widget-config";
import { SDK_VERSION } from "../../../types";

const loading = new Map<string, Promise<ConfigAnswer>>();

/** Two widgets of one workspace on a page, or React mounting one twice, share a request. */
export function loadSettings(
  baseUrl: string,
  publicKey: string
): Promise<ConfigAnswer> {
  const key = `${baseUrl} ${publicKey}`;
  const pending = loading.get(key);
  if (pending) {
    return pending;
  }
  const answer = loadWidgetConfig(
    createRequest({ baseUrl, publicKey }),
    SDK_VERSION
  ).finally(() => loading.delete(key));
  loading.set(key, answer);
  return answer;
}
