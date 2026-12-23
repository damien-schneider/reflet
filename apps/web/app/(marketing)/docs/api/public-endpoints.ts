export type EndpointEntry = readonly [endpoint: string, description: string];

export const WIDGET_CONFIG = `{
  "hideBranding": false,
  "isPublic": true,
  "primaryColor": "#4d5834",
  "widget": {
    "enabled": true,
    "position": "bottom-right",
    "launcher": "icon_text",
    "label": null,
    "allowScreenshots": true,
    "whoCanPost": "everyone",
    "showRoadmap": true,
    "showReleaseNotes": true
  }
}`;

export const READ_ENDPOINTS: readonly EndpointEntry[] = [
  [
    "GET /feedback",
    "The workspace: `id`, `name`, `slug`, branding, `statuses` and public `tags`. Stage and tag ids come from here.",
  ],
  [
    "GET /feedback/list",
    "Optional `status`, `statusId`, `tagId`, `search`, `pagePath`, `sortBy`, `limit`, `offset`. Returns `{ items, total, hasMore }`.",
  ],
  [
    "GET /feedback/item?id=…",
    "One request, with `isSubscribed` for the signed person.",
  ],
  [
    "GET /feedback/similar?title=…",
    "Up to five public requests with a similar title. Fewer than three characters returns `[]`.",
  ],
  [
    "GET /feedback/comments?feedbackId=…",
    "Comments with their `replies`. `sortBy` is `oldest` (default) or `newest`.",
  ],
  [
    "GET /feedback/roadmap",
    "`{ lanes }`, one per stage, with `id`, `name`, `slug`, `color` and public `items`.",
  ],
  [
    "GET /feedback/changelog",
    "Published releases, newest first, with their public requests. `limit` is 20 by default and at most 100.",
  ],
];

export const WRITE_ENDPOINTS: readonly EndpointEntry[] = [
  [
    "POST /feedback/create",
    "`title` (100 characters) and `description` (10,000). Optional `tagId`, `context`, `contactEmail`, which only your team sees, and `internal` with a secret key. Returns 201 `{ feedbackId, isApproved: false }`.",
  ],
  [
    "POST /feedback/vote",
    "Signed. `feedbackId`, optional `voteType`: `upvote` (default) or `downvote`. The same vote twice takes it back. Returns `{ voteCount, voted }`.",
  ],
  [
    "POST /feedback/comment",
    "Signed. `feedbackId`, `body` (5,000 characters), optional `parentId` to reply. Returns 201 `{ id }`.",
  ],
  [
    "POST /feedback/subscribe",
    "Signed. `feedbackId`. Returns `{ subscribed: true, alreadySubscribed }`.",
  ],
  [
    "POST /feedback/unsubscribe",
    "Signed. `feedbackId`. Returns `{ unsubscribed }`, false when nobody was subscribed.",
  ],
];

export const SURVEY_ENDPOINTS: readonly EndpointEntry[] = [
  [
    "GET /surveys/eligible",
    "Optional `respondentId`. Returns `{ surveys }` this person may see now, by schedule, frequency, sampling and response limit.",
  ],
  [
    "GET /surveys/active",
    "Optional `respondentId`, `surveyId`, `triggerType`. Returns the first that matches, or `null`.",
  ],
  [
    "POST /surveys/respond/start",
    "`surveyId`, optional `respondentId`, `pageUrl`, `userAgent`. Returns `{ responseId }`. This counts as shown.",
  ],
  [
    "POST /surveys/respond/answer",
    "`responseId`, `questionId` and `value`: string, number, boolean, list of strings, or `null` to clear it. Returns `{ answerId }`.",
  ],
  [
    "POST /surveys/respond/complete",
    "`responseId`. Checks required answers on the path taken and returns `{ success: true, endingId }`.",
  ],
  [
    "POST /surveys/respond/dismiss",
    "`responseId`. Closes an unfinished response. A finished one stays as it is.",
  ],
];

export const LIST_CALL = `curl --get "$REFLET_API_URL/api/v1/feedback/list" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY" \\
  --data-urlencode 'status=open' \\
  --data-urlencode 'sortBy=newest' \\
  --data-urlencode 'limit=20'`;

export const CREATE_CALL = `curl "$REFLET_API_URL/api/v1/feedback/create" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY" \\
  -H 'Content-Type: application/json' \\
  -d '{
    "title": "Export invoices",
    "description": "Add CSV export to billing.",
    "context": { "url": "https://example.com/billing" }
  }'`;

export const COMMENT_CALL = `curl "$REFLET_API_URL/api/v1/feedback/comment" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY" \\
  -H "X-User-Token: $USER_TOKEN" \\
  -H 'Content-Type: application/json' \\
  -d "{\\"feedbackId\\":\\"$FEEDBACK_ID\\",\\"body\\":\\"CSV would help us.\\"}"`;

export const SCREENSHOT_CALLS = `# Needs jq and a local screenshot.png.
UPLOAD_URL=$(curl -fsS -X POST \\
  "$REFLET_API_URL/api/v1/feedback/screenshot/upload-url" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY" | jq -r '.uploadUrl')

STORAGE_ID=$(curl -fsS "$UPLOAD_URL" \\
  -H 'Content-Type: image/png' \\
  --data-binary @screenshot.png | jq -r '.storageId')

curl "$REFLET_API_URL/api/v1/feedback/screenshot/save" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY" \\
  -H 'Content-Type: application/json' \\
  -d "{\\"feedbackId\\":\\"$FEEDBACK_ID\\",\\"storageId\\":\\"$STORAGE_ID\\"}"`;

export const SURVEY_CALLS = `# Take SURVEY_ID and QUESTION_ID from the first answer.
curl "$REFLET_API_URL/api/v1/surveys/eligible?respondentId=visitor_123" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY"

curl "$REFLET_API_URL/api/v1/surveys/respond/start" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY" \\
  -H 'Content-Type: application/json' \\
  -d "{\\"surveyId\\":\\"$SURVEY_ID\\",\\"respondentId\\":\\"visitor_123\\"}"

curl "$REFLET_API_URL/api/v1/surveys/respond/answer" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY" \\
  -H 'Content-Type: application/json' \\
  -d "{\\"responseId\\":\\"$RESPONSE_ID\\",\\"questionId\\":\\"$QUESTION_ID\\",\\"value\\":9}"

curl "$REFLET_API_URL/api/v1/surveys/respond/complete" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY" \\
  -H 'Content-Type: application/json' \\
  -d "{\\"responseId\\":\\"$RESPONSE_ID\\"}"`;
