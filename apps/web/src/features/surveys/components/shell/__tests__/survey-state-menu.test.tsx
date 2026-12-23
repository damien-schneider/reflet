import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { aSurvey } from "@/features/surveys/__tests__/survey-fixture";
import { SurveyStateMenu } from "@/features/surveys/components/shell/survey-state-menu";
import { answer, resetConvex } from "@/testing/fake-convex";
import { currentAddress, visit } from "@/testing/fake-navigation";

vi.mock("convex/react", () => import("@/testing/fake-convex"));
vi.mock("next/navigation", () => import("@/testing/fake-navigation"));

const LIST = "/dashboard/acme/surveys";

/** Deletes the survey, and gives back the moment the server is done with it. */
const deleteIt = async () => {
  let finish: () => void = () => undefined;
  const deleted = new Promise<null>((resolve) => {
    finish = () => resolve(null);
  });
  answer(api.surveys.mutations.deleteSurvey, () => deleted);
  const { unmount } = render(
    <SurveyStateMenu orgSlug="acme" survey={aSurvey([])} />
  );
  await userEvent.click(screen.getByRole("button", { name: /Survey state/ }));
  await userEvent.click(
    await screen.findByRole("menuitem", { name: /Delete/ })
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Delete survey" })
  );
  return { finish: () => act(async () => finish()), unmount };
};

beforeEach(() => {
  resetConvex();
  visit(`${LIST}/survey`);
});

describe("deleting a survey from its own page", () => {
  it("goes back to the list, also when the page went before the answer", async () => {
    const { finish, unmount } = await deleteIt();
    unmount();
    await finish();
    expect(currentAddress()).toBe(LIST);
  });

  it("leaves somebody alone who went elsewhere meanwhile", async () => {
    const { finish, unmount } = await deleteIt();
    visit("/dashboard/acme/health");
    unmount();
    await finish();
    expect(currentAddress()).toBe("/dashboard/acme/health");
  });
});
