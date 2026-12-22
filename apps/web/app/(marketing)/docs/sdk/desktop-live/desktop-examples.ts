export const MAIN = `import {
  app,
  ipcMain,
  shell,
  type BrowserWindow,
  type IpcMainInvokeEvent,
} from "electron";
import { createTeamToolsHost } from "reflet-sdk/desktop";
import { z } from "zod";

const callSchema = z.object({
  method: z.enum(["GET", "POST"]),
  path: z.string().startsWith("/api/v1/"),
  body: z.string().optional(),
  query: z.record(z.string(), z.string()).optional(),
});

// Call once, after app.whenReady(), with your trusted application window.
export function registerReflet(window: BrowserWindow) {
  const host = createTeamToolsHost({
    appDataDirectory: app.getPath("userData"),
    publicKey: "fb_pub_xxx",
    openExternal: (url) => shell.openExternal(url),
  });

  function assertSender(event: IpcMainInvokeEvent) {
    if (
      event.sender !== window.webContents ||
      event.senderFrame !== window.webContents.mainFrame
    ) {
      throw new Error("Untrusted Reflet IPC sender");
    }
  }

  ipcMain.handle("reflet:account", (event) => {
    assertSender(event);
    return host.account();
  });
  ipcMain.handle("reflet:sign-in", (event) => {
    assertSender(event);
    return host.signIn();
  });
  ipcMain.handle("reflet:sign-out", (event) => {
    assertSender(event);
    return host.signOut();
  });
  ipcMain.handle("reflet:request", (event, call: unknown) => {
    assertSender(event);
    return host.request(callSchema.parse(call));
  });
}`;

export const PRELOAD = `import { contextBridge, ipcRenderer } from "electron";
import type { TeamToolsBridge } from "reflet-sdk/desktop";

const bridge: TeamToolsBridge = {
  account: () => ipcRenderer.invoke("reflet:account"),
  signIn: () => ipcRenderer.invoke("reflet:sign-in"),
  signOut: () => ipcRenderer.invoke("reflet:sign-out"),
  request: (call) => ipcRenderer.invoke("reflet:request", call),
};

contextBridge.exposeInMainWorld("refletTeamTools", bridge);`;

export const RENDERER = `import { RefletFeedback, type TeamToolsBridge } from "reflet-sdk/feedback";

declare global {
  interface Window {
    refletTeamTools: TeamToolsBridge;
  }
}

export function DesktopFeedback() {
  return (
    <RefletFeedback
      publicKey="fb_pub_xxx"
      devtools={false}
      teamTools={window.refletTeamTools}
    />
  );
}`;

export const FEED = `import { describePlace, fetchHubFeed } from "reflet-sdk/live-hub";

export async function readLivePassages() {
  const feed = await fetchHubFeed();
  if (!feed) return null; // No reachable local hub.

  return {
    session: feed.session,
    passages: feed.entries.map((entry) => ({
      id: entry.id,
      atMs: entry.atMs,
      place: describePlace(entry.place),
      lines: entry.lines,
      screenshotIds: entry.screenshotIds,
    })),
    screenshots: feed.screenshots,
  };
}`;

export const HUB = `import {
  LIVE_HUB_DEFAULT_PORT,
  openLiveWindow,
  removeLiveHubFile,
  startLiveHub,
  writeLiveHubFile,
} from "reflet-sdk/live-hub";

// windowDirectory must contain the built live-window.js and live-window.css.
export async function runHub(windowDirectory: string) {
  const hub = await startLiveHub({
    port: LIVE_HUB_DEFAULT_PORT,
    windowDirectory,
  });
  await writeLiveHubFile({
    pid: process.pid,
    port: hub.port,
    secret: hub.secret,
  });
  const opened = await openLiveWindow(hub.url);

  return {
    url: hub.url, // Show this to the user if opened is false.
    opened,
    async close() {
      const stopped = await hub.stopRecording(15_000);
      await hub.close();
      await removeLiveHubFile(process.pid);
      return stopped; // false means the recorder did not acknowledge in time.
    },
  };
}`;

export const HUB_EXPORTS = [
  [
    "startLiveHub({ port, windowDirectory, onEvent? })",
    "A hub with `port`, `url`, `secret`, `stopRecording(timeoutMs)` and `close()`. It only listens on `127.0.0.1`. Port 0 picks a free one.",
  ],
  [
    "fetchHubFeed()",
    "What the running hub holds, or `null` when there is none.",
  ],
  [
    "fetchHubHealth(file)",
    "`{ app, pid, windowConnected }` or `null`. Takes the result of `readLiveHubFile()`.",
  ],
  [
    "readLiveHubFile(), writeLiveHubFile(file), removeLiveHubFile(pid), liveHubFilePath()",
    "`~/.reflet/live.json`, which tells other tools the port and the secret. Only you can read it.",
  ],
  [
    "openLiveWindow(url, { shellPath? }), liveWindowUrl(port)",
    "Opens the recorder, or gives its address. Returns whether a window opened.",
  ],
  [
    "describePlace(place), LIVE_HUB_DEFAULT_PORT",
    "A place in words, and the usual port, 47417.",
  ],
] as const;
