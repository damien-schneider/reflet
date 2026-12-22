import type { CliKey } from "@/features/agents/hooks/use-cli-key";
import { momentLabel } from "@/lib/moment-label";

/** What a person needs to know before asking for one more key. */
export function connectLine({ count, lastUsedAt }: CliKey): string {
  if (!count) {
    return "Generate a key, then run the login command. It stores the key in ~/.reflet/config.json.";
  }
  const used = lastUsedAt
    ? `last used ${momentLabel(lastUsedAt).replace("Today", "today").replace("Yesterday", "yesterday")}`
    : "not used yet";
  return `This workspace already has a CLI key, ${used}. A secret shows only once, so generate one more for a new machine.`;
}
