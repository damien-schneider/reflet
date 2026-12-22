/** The example run, as the agent writes it. */
export const AGENT_COMMAND = "/reflet";

export const AGENT_STEPS = [
  {
    text: "Claimed “Export button does nothing on Safari” until 11:52",
    time: "9:52",
  },
  {
    text: "Read 1 screenshot, ExportMenu.tsx:48 and 2 console errors",
    time: "9:53",
  },
  { text: "Fixed blob.size for Safari, 14 tests pass", time: "10:06" },
  { text: "Opened pull request #486", time: "10:08" },
  {
    text: "Commented “Fixed in #486” and moved it to In progress",
    time: "10:08",
  },
] as const;

export const INSTALL_COMMAND = "npx reflet-cli agent install";
