import { afterEach, expect, test, vi } from "vitest";
import { Reflet } from "../client";
import { RefletError, RefletValidationError } from "../types";

afterEach(() => {
  vi.unstubAllGlobals();
});

test("a 400 response throws RefletValidationError with the server message", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ error: "Title is required" }), {
          status: 400,
        })
      )
    )
  );
  const reflet = new Reflet({ publicKey: "fb_pub_test" });

  const failure = reflet.create({ description: "", title: "" });

  await expect(failure).rejects.toBeInstanceOf(RefletValidationError);
  await expect(failure).rejects.toMatchObject({
    message: "Title is required",
    status: 400,
  });
});

test("other failed statuses stay a plain RefletError", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve(
        new Response(JSON.stringify({ error: "Slow down" }), { status: 429 })
      )
    )
  );
  const reflet = new Reflet({ publicKey: "fb_pub_test" });

  const failure = reflet.list();

  await expect(failure).rejects.toBeInstanceOf(RefletError);
  await expect(failure).rejects.not.toBeInstanceOf(RefletValidationError);
});

test("a baseUrl with a trailing slash still calls the API path", async () => {
  const fetchMock = vi.fn(() =>
    Promise.resolve(new Response(JSON.stringify({}), { status: 200 }))
  );
  vi.stubGlobal("fetch", fetchMock);
  const reflet = new Reflet({
    baseUrl: "https://api.reflet.test/",
    publicKey: "fb_pub_test",
  });

  await reflet.getConfig();

  expect(fetchMock).toHaveBeenCalledWith(
    "https://api.reflet.test/api/v1/feedback",
    expect.anything()
  );
});
