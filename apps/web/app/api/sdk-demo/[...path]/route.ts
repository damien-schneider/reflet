const PREFIX = "/api/sdk-demo/api/v1/";

/** The settings a workspace called Forma would have, so the demo widget starts like a real one. */
const DEMO_CONFIG = {
  hideBranding: false,
  isPublic: true,
  primaryColor: null,
  widget: {
    allowScreenshots: true,
    enabled: true,
    label: null,
    launcher: "icon_text",
    position: "bottom-right",
    showReleaseNotes: true,
    showRoadmap: true,
    whoCanPost: "everyone",
  },
  workspace: { name: "Forma", slug: "forma" },
};

const ANSWERS: Partial<Record<string, object>> = {
  "feedback/create": { feedbackId: "demo" },
  "feedback/screenshot/save": { screenshotId: "demo" },
  "feedback/screenshot/upload-url": { uploadUrl: `${PREFIX}upload` },
  upload: { storageId: "demo" },
};

const notFound = () =>
  Response.json({ error: "The demo has no such page." }, { status: 404 });

const callOf = (request: Request): string =>
  new URL(request.url).pathname.replace(PREFIX, "");

export function GET(request: Request) {
  return callOf(request) === "widget/config"
    ? Response.json(DEMO_CONFIG)
    : notFound();
}

/** Says yes without reading what was sent: nothing written on the demo page is kept. */
export function POST(request: Request) {
  const answer = ANSWERS[callOf(request)];
  return answer ? Response.json(answer) : notFound();
}
