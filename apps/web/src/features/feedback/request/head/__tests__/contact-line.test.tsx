import { screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { openRequest } from "@/features/feedback/request/__tests__/open-request";
import { resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";
import { visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));
vi.mock("@/lib/auth-client", () => import("@/testing/fake-auth-client"));

const words = () =>
  within(screen.getByRole("region", { name: "What they said" }));

beforeAll(pretendLayout);
beforeEach(() => {
  resetConvex();
  window.sessionStorage.clear();
  visit("/dashboard/acme/feedback/dark");
});

describe("the address an anonymous reporter left", () => {
  it("is above their words, ready to write to", () => {
    openRequest({ request: { contactEmail: "ada@example.com" } });
    expect(
      words().getByRole("link", { name: "ada@example.com" })
    ).toHaveAttribute("href", "mailto:ada@example.com");
  });

  it("takes no room when there is none", () => {
    openRequest();
    expect(words().queryByText(/Write to them/)).not.toBeInTheDocument();
  });
});
