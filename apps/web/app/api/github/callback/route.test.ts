import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAuthAction } from "@/lib/auth-server";
import type { GithubConnectContext } from "../connect-context";
import { clearConnectContext, readConnectContext } from "../connect-context";
import {
  exchangeCodeForUserToken,
  redirectToAppInstallation,
  requestUserAuthorization,
} from "../connect-flow";
import { GET } from "./route";

vi.mock("@/lib/auth-server", () => ({ fetchAuthAction: vi.fn() }));
vi.mock("../connect-context", () => ({
  clearConnectContext: vi.fn(() => Promise.resolve()),
  readConnectContext: vi.fn(),
}));
vi.mock("../connect-flow", () => {
  const leaveFor = (location: string) => () =>
    Promise.resolve(new Response(null, { headers: { location }, status: 307 }));
  return {
    exchangeCodeForUserToken: vi.fn(() => Promise.resolve("user-token")),
    redirectToAppInstallation: vi.fn(leaveFor("https://github.com/install")),
    requestUserAuthorization: vi.fn(leaveFor("https://github.com/authorize")),
  };
});

const NONCE = "nonce-of-this-browser";
const STORED: GithubConnectContext = {
  installationId: null,
  nonce: NONCE,
  organizationId: "org_1",
  orgSlug: "acme",
  setupAction: null,
};

/** Where GitHub's visitor ends up, without the origin of our own pages. */
async function comeBack(query: Record<string, string>) {
  const url = new URL("https://www.reflet.app/api/github/callback");
  url.search = new URLSearchParams(query).toString();
  const response = await GET(new Request(url));
  return response.headers
    .get("location")
    ?.replace("https://www.reflet.app", "");
}

describe("GET /api/github/callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(readConnectContext).mockResolvedValue(STORED);
    vi.mocked(fetchAuthAction).mockResolvedValue({ status: "connected" });
  });

  it("refuses a visit this browser did not start", async () => {
    vi.mocked(readConnectContext).mockResolvedValue(null);
    expect(await comeBack({ code: "code", state: NONCE })).toBe("/dashboard");
    expect(exchangeCodeForUserToken).not.toHaveBeenCalled();
  });

  it("goes back to the GitHub page when the visitor stopped on GitHub", async () => {
    expect(
      await comeBack({ error: "access_denied", error_description: "No thanks" })
    ).toBe("/dashboard/acme/project/github?problem=refused");
    expect(clearConnectContext).toHaveBeenCalled();
  });

  it("explains that an owner has to approve the installation", async () => {
    const location = await comeBack({
      setup_action: "request",
      state: NONCE,
    });
    expect(location).toBe("/dashboard/acme/project/github?problem=needs_owner");
    expect(clearConnectContext).toHaveBeenCalled();
  });

  it("never trusts a code or an installation with somebody else’s state", async () => {
    expect(
      await comeBack({ code: "code", installation_id: "42", state: "other" })
    ).toBe("https://github.com/authorize");
    expect(requestUserAuthorization).toHaveBeenCalledWith(
      expect.any(String),
      STORED
    );
    expect(exchangeCodeForUserToken).not.toHaveBeenCalled();
  });

  it("asks who the visitor is after a new installation", async () => {
    expect(
      await comeBack({
        installation_id: "42",
        setup_action: "install",
        state: NONCE,
      })
    ).toBe("https://github.com/authorize");
    expect(requestUserAuthorization).toHaveBeenCalledWith(expect.any(String), {
      ...STORED,
      installationId: "42",
      setupAction: "install",
    });
  });

  it("connects the installation the visitor has access to", async () => {
    vi.mocked(readConnectContext).mockResolvedValue({
      ...STORED,
      installationId: "42",
      setupAction: "install",
    });
    expect(await comeBack({ code: "code", state: NONCE })).toBe(
      "/dashboard/acme/project/github"
    );
    expect(vi.mocked(fetchAuthAction).mock.lastCall?.[1]).toEqual({
      githubUserToken: "user-token",
      installationId: "42",
      organizationId: "org_1",
    });
    expect(clearConnectContext).toHaveBeenCalled();
  });

  it("sends a visitor without an installation to install the app", async () => {
    vi.mocked(fetchAuthAction).mockResolvedValue({
      status: "needs_installation",
    });
    expect(await comeBack({ code: "code", state: NONCE })).toBe(
      "https://github.com/install"
    );
    expect(redirectToAppInstallation).toHaveBeenCalledWith(STORED);
    expect(clearConnectContext).not.toHaveBeenCalled();
  });

  it("comes back to the GitHub page when it fails, and logs why", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.mocked(fetchAuthAction).mockRejectedValue(new Error("Not allowed"));
    expect(await comeBack({ code: "code", state: NONCE })).toBe(
      "/dashboard/acme/project/github?problem=failed"
    );
    expect(clearConnectContext).toHaveBeenCalled();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
