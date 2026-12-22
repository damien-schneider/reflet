import { afterEach, describe, expect, it, vi } from "vitest";
import { RefletError } from "../../../types";
import { describeFailure } from "./describe-failure";

const COPY = { failed: "It did not go through.", offline: "You are offline." };

afterEach(() => vi.restoreAllMocks());

describe("describeFailure", () => {
  it("repeats why the API refused a report", () => {
    const refused = new RefletError("This key was turned off.", 401);
    expect(describeFailure(refused, COPY)).toBe("This key was turned off.");
  });

  it("hides the wording of an outage, on the network or on the server", () => {
    const unreachable = new RefletError("Network error: Failed to fetch", 0);
    const broken = new RefletError("Internal server error", 502);
    expect(describeFailure(unreachable, COPY)).toBe(COPY.failed);
    expect(describeFailure(broken, COPY)).toBe(COPY.failed);
    expect(describeFailure(new TypeError("x is undefined"), COPY)).toBe(
      COPY.failed
    );
  });

  it("says so when the browser is offline", () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    expect(describeFailure(new RefletError("No", 0), COPY)).toBe(COPY.offline);
  });
});
