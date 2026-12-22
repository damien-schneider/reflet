import type { PropDefinition } from "@/components/docs/reference/props-table";

export const PROPS: readonly PropDefinition[] = [
  {
    description:
      "Your public key. Read from `RefletProvider` when you leave it out.",
    name: "publicKey",
    type: "string",
  },
  {
    description:
      "`{ id, email?, name?, avatar? }`. Names the author, without proof.",
    name: "user",
    type: "RefletUser",
  },
  {
    description: "Made by your server. It proves who the author is.",
    name: "userToken",
    type: "string",
  },
  {
    default: '"bottom-right"',
    description: "The corner of the button.",
    name: "position",
    type: '"bottom-right" | "bottom-left" | "top-right" | "top-left"',
  },
  {
    default: "20",
    description: "Distance to the edge, in pixels.",
    name: "offset",
    type: "number",
  },
  {
    default: '"auto"',
    description: "Light, dark, or like the visitor's system.",
    name: "theme",
    type: '"auto" | "light" | "dark"',
  },
  { description: "Any CSS color.", name: "primaryColor", type: "string" },
  {
    default: "null",
    description: 'Opens the panel from the keyboard, e.g. `"mod+shift+f"`.',
    name: "hotkey",
    type: "string | null",
  },
  {
    default: "true",
    description:
      "Takes a screenshot when the panel opens. People can still add one when this is off.",
    name: "captureOnOpen",
    type: "boolean",
  },
  {
    default: "true",
    description: "Sends the last 30 console warnings and errors along.",
    name: "captureConsole",
    type: "boolean",
  },
  {
    description:
      "Facts of your own, e.g. the plan or the release. Text values only.",
    name: "metadata",
    type: "Record<string, string>",
  },
  {
    description:
      "Your own words. The `FeedbackWidgetLabels` type lists every key.",
    name: "labels",
    type: "Partial<FeedbackWidgetLabels>",
  },
  {
    description:
      "Lets people hide the button for this many days, in this browser.",
    name: "dismissForDays",
    type: "number",
  },
  {
    description: "Your own button. Pass both values on to it.",
    name: "renderTrigger",
    type: "({ ref, onClick }) => ReactNode",
  },
  {
    description: "The panel opened or closed.",
    name: "onOpen, onClose",
    type: "() => void",
  },
  {
    description: "The report and its images are saved.",
    name: "onSubmit",
    type: "({ feedbackId }) => void",
  },
  {
    description: "Someone hid the button, until this time in milliseconds.",
    name: "onDismiss",
    type: "({ until }) => void",
  },
  {
    default: "true",
    description: "Shows the button to your users. Your team tools stay.",
    name: "enabled",
    type: "boolean",
  },
  {
    default: "true",
    description: "The tools for your team while you develop.",
    name: "devtools",
    type: "boolean",
  },
  {
    default: "true",
    description: "The tools for your team on a deployed site.",
    name: "teamTools",
    type: "boolean | TeamToolsBridge",
  },
  {
    description: "Your own backend, if you run Reflet yourself.",
    name: "baseUrl",
    type: "string",
  },
  {
    default: '"https://www.reflet.app"',
    description: "Where your team signs in. Change it with `baseUrl`.",
    name: "appUrl",
    type: "string",
  },
];
