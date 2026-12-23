import type { EndpointEntry } from "./public-endpoints";

export const ADMIN_CALL = `export REFLET_SECRET_KEY='fb_sec_your_key'

curl "$REFLET_API_URL/api/v1/admin/feedback/set-status" \\
  -H "Authorization: Bearer $REFLET_SECRET_KEY" \\
  -H 'Content-Type: application/json' \\
  -d "{\\"feedbackId\\":\\"$FEEDBACK_ID\\",\\"status\\":\\"planned\\"}"`;

export const SURVEY_CALL = `curl "$REFLET_API_URL/api/v1/admin/survey/create" \\
  -H "Authorization: Bearer $REFLET_SECRET_KEY" \\
  -H 'Content-Type: application/json' \\
  -d '{
    "title": "Checkout feedback",
    "triggerType": "event",
    "triggerConfig": { "eventName": "checkout_completed", "sampleRate": 50 },
    "display": { "frequency": "until_completed", "position": "bottom_right" },
    "questions": [
      { "type": "nps", "title": "Would you recommend us?", "required": true },
      { "type": "text", "title": "What should change?", "required": false }
    ],
    "endings": [{ "id": "thanks", "title": "Thanks for your feedback" }]
  }'`;

const REQUEST_ENDPOINTS: readonly EndpointEntry[] = [
  [
    "GET /feedback/next",
    "Optional `statuses` and `tagIds`, separated by commas, and `limit` (10). The queue, by priority, votes and age.",
  ],
  [
    "POST /feedback/claim-next",
    "`claimedBy`, optional `statuses` and `tagIds` lists. Claims one request, or returns `null`.",
  ],
  [
    "POST /feedback/claim",
    "`feedbackId`, `claimedBy`. Fails while someone else holds it.",
  ],
  [
    "POST /feedback/create-github-issue",
    "`feedbackId`. Creates the issue, or returns the one already linked. Needs a connected repository.",
  ],
  ["POST /feedback/update", "`feedbackId`, optional `title`, `description`."],
  ["POST /feedback/delete", "`feedbackId`. Moves it to the trash."],
  ["POST /feedback/restore", "`feedbackId`. Takes it out of the trash."],
  [
    "POST /feedback/assign",
    "`feedbackId`, optional `assigneeId`, the user id of a member. Leave it out to unassign.",
  ],
  [
    "POST /feedback/set-status",
    "`feedbackId`, and `status` or the `statusId` of a stage of your own.",
  ],
  [
    "POST /feedback/publication",
    "`feedbackId`, `state`: `internal`, `pending`, `approved` or `rejected`. Rejecting also moves it to the trash.",
  ],
  [
    "POST /feedback/update-tags",
    "`feedbackId`, optional `addTagIds` and `removeTagIds`.",
  ],
  [
    "POST /feedback/update-analysis",
    "`feedbackId`, optional `priority` (`critical`, `high`, `medium`, `low`, `none`), `complexity` (`trivial`, `simple`, `moderate`, `complex`, `very_complex`), `timeEstimate`, `deadline`.",
  ],
  [
    "POST /comment/create",
    "`feedbackId`, `body`, optional `parentId` and `agentName`. Posts as your team, and names the agent when you pass one.",
  ],
  ["POST /comment/update", "`commentId`, `body`."],
  ["POST /comment/delete", "`commentId`. Its replies go too."],
  ["POST /comment/mark-official", "`commentId`, `isOfficial`."],
];

const STAGE_ENDPOINTS: readonly EndpointEntry[] = [
  ["GET /tags", "Every tag, private ones too."],
  [
    "POST /tag/create",
    "`name`, `color`, optional `description`, `icon`, `isPublic`.",
  ],
  ["POST /tag/update", "`tagId` and the fields to change."],
  ["POST /tag/delete", "`tagId`."],
  ["GET /statuses", "Your stages."],
  ["POST /status/create", "`name`, `color`, optional `icon`."],
  ["POST /status/update", "`statusId` and the fields to change."],
  [
    "POST /status/delete",
    "`statusId`. Its requests move to another stage of the same kind, so there has to be one.",
  ],
];

const RELEASE_ENDPOINTS: readonly EndpointEntry[] = [
  [
    "GET /releases",
    "Optional `status` (`all`, `draft`, `published`), `limit` (50, at most 100), `offset`. Returns `{ items, total, hasMore }`.",
  ],
  ["GET /release?id=…", "One release with its `linkedFeedback`."],
  [
    "POST /release/create",
    "`title`, optional `description`, `version`. Creates a draft and returns `{ id }`. A version is used once and has at most 50 characters.",
  ],
  ["POST /release/update", "`releaseId` and the fields to change."],
  [
    "POST /release/publish",
    "`releaseId`. Publishes and tells the people chosen for this release. When nobody chose, that is everybody who subscribed or asked for what is in it.",
  ],
  ["POST /release/unpublish", "`releaseId`."],
  ["POST /release/delete", "`releaseId`."],
  [
    "POST /release/link-feedback",
    "`releaseId`, `feedbackId`, `action`: `link` or `unlink`.",
  ],
  [
    "POST /release/schedule",
    "`releaseId`, `scheduledPublishAt`, optional `feedbackStatus` to give the linked requests on that day. `emailSubscribers`, `notifyVoters` and `pushToGithub` take `true` or `false`. What you leave out stays as it was chosen before, also when you only move the day. Returns `scheduledPublishAt` and `willTell`: the three switches and `emailCount`, how many people get an email.",
  ],
  ["POST /release/cancel-schedule", "`releaseId`."],
];

const MILESTONE_ENDPOINTS: readonly EndpointEntry[] = [
  [
    "GET /milestones",
    "Optional `status` (`all`, `active`, `completed`, `archived`). Returns a list.",
  ],
  ["GET /milestone?id=…", "One milestone with its requests."],
  [
    "POST /milestone/create",
    "`name`, `color`, `timeHorizon`, optional `description`, `emoji`, `targetDate`, `isPublic`. Returns `{ id }`.",
  ],
  ["POST /milestone/update", "`milestoneId` and the fields to change."],
  ["POST /milestone/complete", "`milestoneId`."],
  ["POST /milestone/delete", "`milestoneId`."],
  [
    "POST /milestone/link-feedback",
    "`milestoneId`, `feedbackId`, `action`: `link` or `unlink`.",
  ],
];

const SURVEY_ENDPOINTS: readonly EndpointEntry[] = [
  [
    "GET /surveys",
    "Optional `status`: `draft`, `active`, `paused` or `closed`.",
  ],
  ["GET /survey?id=…", "One survey with its questions."],
  [
    "POST /survey/create",
    "`title`, `triggerType`, optional `description`, `questions`, `triggerConfig`, `display`, `endings`. Creates a draft.",
  ],
  [
    "POST /survey/update",
    "`surveyId` and `title`, `description`, `triggerType`, `triggerConfig`, `display`, `endings`, `startsAt`, `endsAt`, `maxResponses` or `linkEnabled`. `null` clears a date or a limit. Questions stay as they are.",
  ],
  ["POST /survey/update-status", "`surveyId`, `status`."],
  ["POST /survey/duplicate", "`surveyId`, optional `title`."],
  ["POST /survey/delete", "`surveyId`. Its responses go too."],
  ["GET /survey/analytics?id=…", "Numbers per question."],
  [
    "GET /survey/responses?id=…",
    "Optional `status`, `limit` (50), `cursor`. Returns `{ page, continueCursor, isDone }`. Pass `continueCursor` as `cursor` until `isDone`.",
  ],
];

const WORKSPACE_ENDPOINTS: readonly EndpointEntry[] = [
  ["GET /organization", "The workspace settings."],
  [
    "POST /organization/update",
    "Optional `name`, `isPublic`, `primaryColor`, `supportEnabled`. `isPublic` opens or closes your portal.",
  ],
  ["GET /members", "Members and their user ids."],
  ["GET /invitations", "Open invitations."],
  [
    "POST /invitation/create",
    "`email`. Invites a member and returns `{ id }`. Admins are invited in the dashboard.",
  ],
  ["POST /invitation/cancel", "`invitationId`."],
  ["GET /duplicates", "Pairs that may ask for the same thing."],
  [
    "POST /duplicate/resolve",
    "`pairId`, `action`: `confirm` or `reject`. This only marks the pair.",
  ],
  [
    "POST /duplicate/merge",
    "`sourceFeedbackId`, `targetFeedbackId`, optional `pairId`. Votes and followers move over. Comments and tags do not.",
  ],
  [
    "GET /screenshots?feedbackId=…",
    "Images of a request, with their addresses.",
  ],
  ["POST /screenshot/delete", "`screenshotId`. Deletes the images too."],
];

export const ADMIN_GROUPS = [
  { endpoints: REQUEST_ENDPOINTS, title: "Requests and comments" },
  { endpoints: STAGE_ENDPOINTS, title: "Tags and stages" },
  { endpoints: RELEASE_ENDPOINTS, title: "Releases" },
  { endpoints: MILESTONE_ENDPOINTS, title: "Milestones" },
  { endpoints: SURVEY_ENDPOINTS, title: "Surveys, for your team" },
  { endpoints: WORKSPACE_ENDPOINTS, title: "Workspace, duplicates and images" },
] as const;
