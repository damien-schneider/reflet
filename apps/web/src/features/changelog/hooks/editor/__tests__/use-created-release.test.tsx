import { Toaster } from "@ctrl-ui/react/ui/toast";
import { act, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { useCreatedRelease } from "@/features/changelog/hooks/editor/use-created-release";
import { toId } from "@/lib/convex-helpers";
import { announceDeparture } from "@/lib/departure";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const SAVED = "/dashboard/acme/changelog/release_1/edit";
const releaseId = toId("releases", "release_1");

beforeEach(() => visit("/dashboard/acme/changelog/new?preview=email"));

it("gives the page the address of the draft, and keeps its view", () => {
  const { result } = renderHook(() => useCreatedRelease("acme"));
  act(() => result.current(releaseId));
  expect(currentAddress()).toBe(`${SAVED}?preview=email`);
});

it("leaves the address alone while the page they chose loads", async () => {
  render(<Toaster />);
  const { result } = renderHook(() => useCreatedRelease("acme"));
  announceDeparture("/dashboard/acme/roadmap");
  act(() => result.current(releaseId));
  expect(currentAddress()).toBe("/dashboard/acme/changelog/new?preview=email");

  await userEvent.click(await screen.findByRole("button", { name: "Open" }));
  expect(currentAddress()).toBe(SAVED);
});
