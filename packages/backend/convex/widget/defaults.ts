/** Green, until a workspace picks its own color. */
export const DEFAULT_PRIMARY_COLOR = "#59724b";

/** How a live chat looks and greets before anybody changes it. */
export const CHAT_DEFAULTS = {
  autoOpen: false,
  position: "bottom-right",
  showLauncher: true,
  welcomeMessage: "Hi there. How can we help?",
  zIndex: 9999,
} as const;
