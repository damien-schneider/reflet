import { Toaster, toast } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FunctionReturnType } from "convex/server";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { aSurvey } from "@/features/surveys/__tests__/survey-fixture";
import { ExportResponsesButton } from "@/features/surveys/components/responses/export-responses-button";
import { answer, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const { exportResponses } = api.surveys.queries;
type Export = FunctionReturnType<typeof exportResponses>;

const CUT_SHORT: Export = { questions: [], rows: [], truncated: true };

const startExport = async () => {
  let arrive: () => void = () => undefined;
  const written = new Promise<Export>((resolve) => {
    arrive = () => resolve(CUT_SHORT);
  });
  answer(exportResponses, () => written);
  const page = (isOpen: boolean) => (
    <>
      {isOpen ? (
        <ExportResponsesButton period="all" survey={aSurvey([])} />
      ) : null}
      <Toaster />
    </>
  );
  const { rerender } = render(page(true));
  await userEvent.click(screen.getByRole("button", { name: "Export CSV" }));
  return {
    arrive: () => act(async () => arrive()),
    leave: () => rerender(page(false)),
  };
};

beforeAll(() => {
  pretendLayout();
  URL.createObjectURL = vi.fn(() => "blob:responses");
  URL.revokeObjectURL = vi.fn();
});
beforeEach(resetConvex);
afterEach(() => {
  act(() => toast.dismiss());
});

describe("ExportResponsesButton", () => {
  it("says when the file holds only the newest responses", async () => {
    const { arrive } = await startExport();
    await arrive();
    expect(await screen.findByText(/^The file holds the newest/)).toBeVisible();
  });

  it("says nothing about a file nobody got", async () => {
    const { arrive, leave } = await startExport();
    leave();
    await arrive();
    expect(screen.queryByText(/^The file holds the newest/)).toBeNull();
  });
});
