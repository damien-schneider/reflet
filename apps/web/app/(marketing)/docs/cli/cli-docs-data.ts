export const HELP_CODE = `npx reflet-cli@latest --help

# Or install the reflet command
npm install -g reflet-cli`;

export const LOGIN_CODE = `npx reflet-cli login
npx reflet-cli org get --json

# Your own backend: the address without /api/v1
npx reflet-cli login --api-url https://your-deployment.convex.site`;

export const INIT_CODE = `# In the folder of your app
npx reflet-cli init --public-key fb_pub_xxx --dry-run
npx reflet-cli init --public-key fb_pub_xxx --yes
npx reflet-cli doctor`;

export const INSTALL_CODE = `npx reflet-cli agent install --dry-run
npx reflet-cli agent install

# Only the live workflow, for every repository on this computer
npx reflet-cli agent install --global`;

export const QUEUE_CODE = `# Look without taking anything
npx reflet-cli feedback next --statuses open,planned --limit 5 --json

# Take one request and move it to in progress
npx reflet-cli feedback claim-next --as my-agent --json

# Read it, with the id you got
npx reflet-cli feedback get "$FEEDBACK_ID" --json
npx reflet-cli feedback comments "$FEEDBACK_ID" --json
npx reflet-cli screenshot download "$FEEDBACK_ID"

# Open a GitHub issue for it, if GitHub is connected
npx reflet-cli feedback issue "$FEEDBACK_ID" --json

# When it is really done
npx reflet-cli feedback status "$FEEDBACK_ID" completed`;

export const LIVE_CODE = `# First terminal: leave it running
npx reflet-cli live

# Second terminal, in the repository your agent edits
npx reflet-cli live watch --json`;

export const VALUES_CODE = `npx reflet-cli feedback list --sort votes --limit 20 --offset 0 --json
npx reflet-cli milestone create --name 'Billing' --color blue --horizon next_quarter
npx reflet-cli survey create --title 'Checkout' --trigger manual \\
  --questions '[{"type":"nps","title":"Would you recommend us?","required":true}]'
npx reflet-cli release schedule "$RELEASE_ID" --at 2027-01-15T09:00:00Z`;

export const INIT_NOTES = [
  "`init` knows Next.js, Vite with React and React Router. It installs `reflet-sdk` with the package manager you use, adds `RefletFeedback` to the root of your app and writes the public key to your env file.",
  "It changes nothing where the collector already exists, and prints the code to paste when it does not know the file.",
  "`--dry-run` writes nothing. `--skip-install` leaves out the package. `--yes` asks nothing. `--cwd` picks the folder of one app in a monorepo.",
  "`--position` is `bottom-right`, `bottom-left`, `top-right` or `top-left`.",
  "`doctor` checks the package, the component and the env value, and exits with 1 when one is missing. It does not check that the key works.",
] as const;

export const WATCH_NOTES = [
  "`live watch` waits for the next passage, up to `--timeout` seconds, 90 by default and 3600 at most. Call it again to go on.",
  "It returns what was said, what was clicked, source locations and screenshots. Screenshots go to `.reflet/live/<sessionId>`, and what you already received is remembered in `.reflet/live/watch.json`.",
  "When no recording window runs, it exits with 1.",
  "`live --port` picks another port, and `--no-open` opens no window.",
  "Stop with Ctrl+C and wait: the last uploads get up to 15 seconds.",
] as const;

export const COMMAND_GROUPS = [
  {
    actions:
      "list, get, create, update, delete, restore, assign, status, tags, analysis",
    description:
      "Requests. `list` takes `--status`, `--status-id`, `--tag`, `--search`, `--sort`, `--limit` and `--offset`. `assign` without a user id removes the owner.",
    resource: "feedback",
  },
  {
    actions: "next, claim-next, claim, issue, comments, comment",
    description:
      "Work through requests. `comment --body` answers in the name of your workspace, and `--parent` replies in a thread.",
    resource: "feedback",
  },
  {
    actions: "update, delete, official",
    description:
      "One comment. `update` needs `--body`, and `official` takes `true` or `false`.",
    resource: "comment",
  },
  {
    actions:
      "list, get, create, update, publish, unpublish, delete, link, schedule, cancel-schedule",
    description:
      "Releases. `schedule` needs `--at`, and `--feedback-status` moves the linked requests. `--email-subscribers`, `--notify-voters` and `--push-to-github` take `true` or `false`; what you leave out stays as it was chosen, and the answer says who will be told. `link` takes the release, the request, and `link` or `unlink`.",
    resource: "release",
  },
  {
    actions: "list, get, create, update, complete, delete, link",
    description:
      "Milestones. `create` needs `--name`, `--color` and `--horizon`: `now`, `next_month`, `next_quarter`, `half_year`, `next_year` or `future`. `--target-date 2027-01-08` gives it a day.",
    resource: "milestone",
  },
  {
    actions: "list, create, update, delete",
    description:
      "Tags. `create` needs `--name` and `--color`. `--public true` shows a tag on your portal.",
    resource: "tag",
  },
  {
    actions: "list, create, update, delete",
    description:
      "The stages of your board. `create` needs `--name` and `--color`.",
    resource: "status",
  },
  {
    actions:
      "list, get, create, update, status, duplicate, delete, analytics, responses",
    description:
      "Surveys. `create` needs `--title`, `--trigger` and `--questions`. `update` changes settings, not questions. `status` takes `draft`, `active`, `paused` or `closed`.",
    resource: "survey",
  },
  {
    actions: "list, download, delete",
    description:
      "Screenshots of a request. `download` writes to `.reflet/screenshots/<feedbackId>/`, or to `--out`.",
    resource: "screenshot",
  },
  {
    actions: "list, resolve, merge",
    description:
      "Similar requests. `resolve` takes the pair and `confirm` or `reject`. `merge` takes the request to close and the one to keep, moves votes and followers, and leaves comments and tags where they are.",
    resource: "duplicate",
  },
  {
    actions: "list",
    description: "Members and their user ids, for `feedback assign`.",
    resource: "member",
  },
  {
    actions: "list, create, cancel",
    description:
      "Invitations. `create` needs `--email` and invites members. Make somebody an admin in Settings, Members.",
    resource: "invitation",
  },
  {
    actions: "get, update",
    description:
      "Your workspace. `update` takes `--name`, `--public`, `--support` and `--color`, which needs Pro.",
    resource: "org",
  },
  {
    actions: "config get; roadmap get; changelog list",
    description: "What your portal shows, read with your secret key.",
    resource: "config, roadmap, changelog",
  },
] as const;
