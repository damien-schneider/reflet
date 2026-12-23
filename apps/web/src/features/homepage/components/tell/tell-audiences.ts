/** Which way each small person looks before there is news. */
export const EVERYONE_TURNS = [
  "rotate-12",
  "-rotate-70",
  "rotate-90",
  "rotate-150",
  "-rotate-20",
  "rotate-45",
  "-rotate-120",
  "rotate-70",
  "-rotate-45",
  "rotate-120",
  "rotate-20",
  "-rotate-90",
] as const;

export const FOLLOWER_TURNS = ["-rotate-45", "rotate-70", "rotate-20"] as const;

export const POSTER_TURNS = ["rotate-0"] as const;

export const RELEASE = {
  answers: "Export button does nothing on Safari",
  date: "March 31, 2026",
  note: "Export now downloads your report in Safari 17 and 18. It used to stop silently when the file was larger than 1 MB.",
  short: "Export now downloads your report in Safari 17 and 18.",
  title: "Exports work in Safari again",
  version: "v2.14",
} as const;
