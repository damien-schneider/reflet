import { startLiveHub } from "reflet-sdk/live-hub";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runLive } from "../live/live-command";

const { RUNNING_PORT } = vi.hoisted(() => ({ RUNNING_PORT: 47_417 }));

vi.mock("reflet-sdk/live-hub", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  fetchHubHealth: vi.fn(() => Promise.resolve({ windowConnected: true })),
  readLiveHubFile: vi.fn(() =>
    Promise.resolve({ pid: process.pid, port: RUNNING_PORT, secret: "s" })
  ),
  startLiveHub: vi.fn(),
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("reflet live with a hub already running", () => {
  it("refuses another --port instead of silently using the running hub", async () => {
    const stderr = vi
      .spyOn(process.stderr, "write")
      .mockImplementation(() => true);

    const code = await runLive(["--port", "5000", "--no-open"]);

    expect(code).toBe(1);
    expect(startLiveHub).not.toHaveBeenCalled();
    expect(String(stderr.mock.calls[0]?.[0])).toContain(
      `on port ${RUNNING_PORT}. Stop it first to use --port 5000`
    );
  });

  it("reuses the running hub when --port names its port", async () => {
    vi.spyOn(process.stdout, "write").mockImplementation(() => true);

    const code = await runLive(["--port", String(RUNNING_PORT), "--no-open"]);

    expect(code).toBe(0);
    expect(startLiveHub).not.toHaveBeenCalled();
  });
});
