import { act, render, screen } from "@testing-library/react";
import {
  redirect as leave,
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { beforeEach, expect, it, vi } from "vitest";
import {
  currentAddress,
  redirect,
  router,
  visit,
} from "@/testing/fake-navigation";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

function Page() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { push } = useRouter();
  return (
    <>
      <p>
        {orgSlug} at {usePathname()}, tab {useSearchParams().get("tab")}
      </p>
      <button
        onClick={() => push("/dashboard/acme/inbox?tab=mine")}
        type="button"
      >
        Go
      </button>
    </>
  );
}

beforeEach(() => visit("/dashboard/acme?tab=all", { orgSlug: "acme" }));

it("shows the page the address it was opened at", () => {
  render(<Page />);
  expect(screen.getByText("acme at /dashboard/acme, tab all")).toBeVisible();
});

it("moves the address with the router, and the page with it", () => {
  render(<Page />);
  act(() => screen.getByRole("button", { name: "Go" }).click());
  expect(currentAddress()).toBe("/dashboard/acme/inbox?tab=mine");
  expect(router.push).toHaveBeenCalledOnce();
  expect(
    screen.getByText("acme at /dashboard/acme/inbox, tab mine")
  ).toBeVisible();
});

it("follows an address the page wrote itself", () => {
  render(<Page />);
  act(() => window.history.replaceState(null, "", "?tab=closed"));
  expect(screen.getByText(/tab closed/)).toBeVisible();
});

it("stops at a redirect and forgets it on the next visit", () => {
  expect(() => leave("/login")).toThrow("Redirected to /login");
  expect(redirect).toHaveBeenCalledWith("/login");
  visit("/dashboard/acme");
  expect(redirect).not.toHaveBeenCalled();
});
