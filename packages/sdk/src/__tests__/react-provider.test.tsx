import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { RefletProvider, useRefletContext } from "../react-context";
import { useFeedbackList } from "../react-query-hooks";
import type { RefletUser } from "../types";

const BASE_URL = "https://api.reflet.test";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

function listBody(title: string) {
  return { hasMore: false, items: [{ id: title, title }], total: 1 };
}
/** Fetch stub that answers every list call and records the user id each request carried. */
function recordUserIds() {
  const sentUserIds: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((_input: string, init?: RequestInit) => {
      const token = new Headers(init?.headers).get("X-User-Token");
      sentUserIds.push(
        token ? JSON.parse(atob(token.split(".")[1] ?? "")).id : null
      );
      return Promise.resolve(jsonResponse(listBody("a")));
    })
  );
  return sentUserIds;
}

function FeedbackTitles({ search }: { search?: string }) {
  const { data } = useFeedbackList({ search });
  return <p>{data?.items.map((item) => item.title).join(",") ?? "none"}</p>;
}

function SwitchUser({ to }: { to: RefletUser }) {
  const { setUser, user } = useRefletContext();
  return (
    <>
      <p>user:{user?.id ?? "anonymous"}</p>
      <button onClick={() => setUser(to)} type="button">
        switch
      </button>
    </>
  );
}

test("identifies a user passed to the provider after mount", async () => {
  const sentUserIds = recordUserIds();
  const tree = (user?: RefletUser) => (
    <RefletProvider baseUrl={BASE_URL} publicKey="fb_pub_test" user={user}>
      <FeedbackTitles />
    </RefletProvider>
  );
  const { rerender } = render(tree());
  await waitFor(() => expect(sentUserIds).toEqual([null]));

  rerender(tree({ id: "user_42" }));

  await waitFor(() => expect(sentUserIds).toEqual([null, "user_42"]));
});

test("keeps setUser while the parent re-renders the same inline user", () => {
  const tree = () => (
    <RefletProvider
      baseUrl={BASE_URL}
      publicKey="fb_pub_test"
      user={{ id: "user_1" }}
    >
      <SwitchUser to={{ id: "user_2" }} />
    </RefletProvider>
  );
  const { rerender } = render(tree());

  act(() => screen.getByRole("button", { name: "switch" }).click());
  rerender(tree());

  expect(screen.getByText("user:user_2")).toBeTruthy();
});

test("shows the latest search when an earlier request answers last", async () => {
  const pending = new Map<string, (response: Response) => void>();
  vi.stubGlobal(
    "fetch",
    vi.fn(
      (input: string) =>
        new Promise<Response>((resolve) => {
          pending.set(new URL(input).searchParams.get("search") ?? "", resolve);
        })
    )
  );
  const tree = (search: string) => (
    <RefletProvider baseUrl={BASE_URL} publicKey="fb_pub_test">
      <FeedbackTitles search={search} />
    </RefletProvider>
  );
  const { rerender } = render(tree("bug"));
  rerender(tree("bugs"));
  await waitFor(() => expect(pending.size).toBe(2));

  await act(async () => {
    pending.get("bugs")?.(jsonResponse(listBody("newer")));
    await Promise.resolve();
  });
  await screen.findByText("newer");
  await act(async () => {
    pending.get("bug")?.(jsonResponse(listBody("older")));
    await Promise.resolve();
  });

  expect(screen.getByText("newer")).toBeTruthy();
});
