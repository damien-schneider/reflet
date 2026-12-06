import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runLogin } from "../commands/login";

const SELF_HOSTED = "https://reflet.internal.example";

let dir: string;
let configPath: string;
let fetchSpy: ReturnType<typeof vi.fn>;
let stderr: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "reflet-login-"));
  configPath = join(dir, "config.json");
  stderr = "";
  fetchSpy = vi.fn(async () => Response.json({ name: "Acme" }));
  vi.stubGlobal("fetch", fetchSpy);
  vi.stubEnv("REFLET_API_KEY", "");
  vi.stubEnv("REFLET_API_URL", "");
  vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  vi.spyOn(process.stderr, "write").mockImplementation((chunk) => {
    stderr += String(chunk);
    return true;
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  rmSync(dir, { force: true, recursive: true });
});

describe("runLogin", () => {
  it("keeps the stored self-hosted API URL when logging in again", async () => {
    writeFileSync(
      configPath,
      JSON.stringify({ apiKey: "fb_sec_old", apiUrl: SELF_HOSTED })
    );

    const code = await runLogin(["--api-key", "fb_sec_new"], configPath);

    expect(code).toBe(0);
    expect(String(fetchSpy.mock.calls[0]?.[0])).toBe(
      `${SELF_HOSTED}/api/v1/admin/organization`
    );
    expect(JSON.parse(readFileSync(configPath, "utf8"))).toEqual({
      apiKey: "fb_sec_new",
      apiUrl: SELF_HOSTED,
    });
  });

  it("reports a rejected key and stores nothing", async () => {
    fetchSpy.mockResolvedValueOnce(
      Response.json({ error: "Invalid API key" }, { status: 401 })
    );

    const code = await runLogin(["--api-key", "fb_sec_bad"], configPath);

    expect(code).toBe(1);
    expect(stderr).toContain("Key rejected by");
    expect(stderr).toContain("Invalid API key");
    expect(() => readFileSync(configPath)).toThrow();
  });

  it("warns that REFLET_API_KEY still overrides the stored key", async () => {
    vi.stubEnv("REFLET_API_KEY", "fb_sec_env");

    const code = await runLogin(["--api-key", "fb_sec_new"], configPath);

    expect(code).toBe(0);
    expect(stderr).toContain("REFLET_API_KEY is set");
  });
});
