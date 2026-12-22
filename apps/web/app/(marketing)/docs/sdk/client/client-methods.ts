export const READS = [
  [
    "getConfig()",
    "Name, logo, color, public tags and stages of the workspace.",
  ],
  ["list(params?)", "`{ items, total, hasMore }`, with the filters below."],
  [
    "get(feedbackId)",
    "One request, with `hasVoted` and `isSubscribed`. Throws `RefletNotFoundError` when it is gone.",
  ],
  [
    "getComments(feedbackId, sortBy?)",
    "Comments with their replies. `oldest` (default) or `newest`.",
  ],
  ["getRoadmap()", "`{ lanes }`, one per stage, each with its `items`."],
  ["getChangelog(limit?)", "Published releases with their requests."],
] as const;

export const WRITES = [
  [
    "create({ title, description, context? })",
    "`{ feedbackId, isApproved }`. Needs no user. It waits for triage before others see it.",
  ],
  [
    "vote(feedbackId, type?)",
    "`{ voted, voteCount }`. `upvote` (default) or `downvote`. The same vote twice takes it back.",
  ],
  [
    "comment({ feedbackId, body, parentId? })",
    "Adds a comment. `parentId` replies to one.",
  ],
  ["subscribe(feedbackId)", "Follows the request for this person."],
  ["unsubscribe(feedbackId)", "Stops following it."],
] as const;

export const LIST_PARAMS = [
  ["search", "string", "Looks in titles and descriptions."],
  [
    "status",
    "FeedbackStatus",
    "`open`, `under_review`, `planned`, `in_progress`, `completed` or `closed`.",
  ],
  ["statusId", "string", "A stage of your own, from `getConfig()`."],
  ["sortBy", "string", "`votes`, `newest`, `oldest` or `comments`."],
  ["limit, offset", "number", "At most 100 at a time."],
] as const;

export const READING = `import { Reflet } from "reflet-sdk";

const reflet = new Reflet({ publicKey: "fb_pub_xxx" });

export async function findRequests(search: string, offset = 0) {
  const { hasMore, items } = await reflet.list({ search, limit: 20, offset });
  return { items, nextOffset: hasMore ? offset + items.length : null };
}`;

export const RESPONDING = `import { Reflet } from "reflet-sdk";

export async function support(userToken: string, feedbackId: string) {
  const reflet = new Reflet({ publicKey: "fb_pub_xxx", userToken });

  const { voteCount } = await reflet.vote(feedbackId);
  await reflet.comment({ feedbackId, body: "This would save us an hour." });
  await reflet.subscribe(feedbackId);
  return voteCount;
}`;

export const SCREENSHOT = `import type { Reflet } from "reflet-sdk";

function readStorageId(answer: unknown): string {
  if (
    typeof answer === "object" &&
    answer !== null &&
    "storageId" in answer &&
    typeof answer.storageId === "string"
  ) {
    return answer.storageId;
  }
  throw new Error("The upload returned no storageId");
}

export async function attachScreenshot(
  reflet: Reflet,
  feedbackId: string,
  image: Blob
) {
  const { uploadUrl } = await reflet.getScreenshotUploadUrl();
  const upload = await fetch(uploadUrl, {
    body: image,
    headers: { "Content-Type": image.type },
    method: "POST",
  });
  if (!upload.ok) {
    throw new Error(\`The upload failed with \${upload.status}\`);
  }
  return await reflet.saveScreenshot({
    captureSource: "widget",
    feedbackId,
    mimeType: image.type,
    size: image.size,
    storageId: readStorageId(await upload.json()),
  });
}`;

export const ERRORS = `import type { Reflet } from "reflet-sdk";
import { RefletError } from "reflet-sdk";

export async function send(reflet: Reflet, title: string, description: string) {
  try {
    await reflet.create({ title, description });
    return "Thanks, your request arrived.";
  } catch (error) {
    if (error instanceof RefletError) {
      return error.status === 0
        ? "You seem to be offline. Try again."
        : error.message;
    }
    throw error;
  }
}`;
