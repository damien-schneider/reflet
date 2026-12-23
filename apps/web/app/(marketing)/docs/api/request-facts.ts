export const FIRST_CALL = `export REFLET_API_URL='https://harmless-clam-802.convex.site'
export REFLET_PUBLIC_KEY='fb_pub_your_key'

curl "$REFLET_API_URL/api/v1/feedback" \\
  -H "Authorization: Bearer $REFLET_PUBLIC_KEY"`;

export const KEY_ROWS = [
  {
    cells: [
      "fb_pub_",
      "Safe in the browser. Reads public workspaces, posts requests and screenshots, and shows surveys. Private workspaces accept the posts and surveys, and refuse the reads.",
    ],
    key: "public",
  },
  {
    cells: [
      "fb_sec_",
      "Your server only. Everything above, plus private data, internal requests and every admin endpoint. It does not stand in for a signed user token.",
    ],
    key: "secret",
  },
] as const;

export const SIGNED_HEADERS = `Authorization: Bearer fb_pub_your_key
X-User-Token: <token from signUser>`;

export const LIMIT_ROWS = [
  {
    cells: ["Create, vote, comment, subscribe, unsubscribe", "30", "600"],
    key: "write",
  },
  {
    cells: ["Ask for a screenshot upload address", "60", "300"],
    key: "uploads",
  },
  { cells: ["Start or dismiss a survey", "60", "600"], key: "start" },
  { cells: ["Answer or complete a survey", "300", "3,000"], key: "answer" },
] as const;

export const ERROR_ROWS = [
  {
    cells: [
      "400",
      "The JSON, a field or a rule is wrong, such as a survey answer out of range. Or the plan has no room for another request. `error` says which.",
    ],
    key: "400",
  },
  {
    cells: [
      "401",
      "The key is missing or wrong. Or the call acts for a person, and has no valid `X-User-Token`. A workspace that only takes requests from signed-in people also answers `POST /feedback/create` this way.",
    ],
    key: "401",
  },
  {
    cells: [
      "403",
      "The site is not on the key’s list, a public key read a private workspace or called an admin endpoint, or screenshots are turned off for the widget.",
    ],
    key: "403",
  },
  {
    cells: [
      "404",
      "Nothing you may read has this id. Some lists answer `[]` instead.",
    ],
    key: "404",
  },
  {
    cells: [
      "409",
      "It clashes with what is there, such as a tag with the same slug, or the last stage of its kind.",
    ],
    key: "409",
  },
  {
    cells: [
      "429",
      "Too many calls. Most limits are per minute. `POST /feedback/create` with a public key also stops one visitor, or a whole board, for some hours. `error` says how long to wait.",
    ],
    key: "429",
  },
  {
    cells: ["500", "Something failed on our side. Try again in a moment."],
    key: "500",
  },
] as const;

export const SESSION_ROUTES = `GET  /identity /list /detail /live /segments/context-choices
POST /start /collection /update /delete /events /upload-url
POST /segments /segments/context /segments/correct /segments/retry
POST /speakers /speakers/token /evidence /evidence/remove /analyze
POST /proposals/{decide,edit,clarify,verify,merge,separate,delete,feedback}
POST /handoffs /handoffs/preview /handoffs/delivered
POST /intentions/{accept,change,answer,attach,keep-separate,detach}`;
