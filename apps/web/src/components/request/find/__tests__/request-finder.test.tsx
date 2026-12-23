import { Button } from "@ctrl-ui/react/ui/button";
import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RequestFinder } from "@/components/request/find/request-finder";
import { RequestPicker } from "@/components/request/find/request-picker";
import { toId } from "@/lib/convex-helpers";
import { answerPart, resetConvex } from "@/testing/fake-convex";
import { pretendLayout } from "@/testing/fake-layout";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

pretendLayout();

const { search } = api.duplicates.compare;
const organizationId = toId("organizations", "org_1");
const DARK_MODE = {
  _id: "r1",
  organizationStatus: null,
  status: "open",
  title: "Dark mode",
  voteCount: 48,
} as const;
const OKTA = {
  _id: "r2",
  organizationStatus: null,
  status: "planned",
  title: "Sign in with Okta",
  voteCount: 17,
} as const;

const questions: unknown[] = [];

beforeEach(() => {
  resetConvex();
  questions.length = 0;
  answerPart(search, (args) => {
    questions.push(args);
    return [DARK_MODE, OKTA].filter(({ title }) =>
      title.toLowerCase().includes(args.text)
    );
  });
});

const field = () => screen.getByPlaceholderText("Search your requests");

describe("RequestPicker", () => {
  const open = async (onPick: () => void) => {
    const user = userEvent.setup();
    render(
      <RequestPicker
        linkTo="release"
        onPick={onPick}
        organizationId={organizationId}
      >
        <Button>Link a request</Button>
      </RequestPicker>
    );
    expect(questions).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Link a request" }));
    return user;
  };

  it("asks the server only once it is open, for what can still be linked", async () => {
    const onPick = vi.fn();
    const user = await open(onPick);

    expect(questions).toEqual([
      { linkTo: "release", organizationId, text: "" },
    ]);
    expect(field()).toHaveFocus();
    await user.click(screen.getByText("Dark mode"));

    expect(onPick).toHaveBeenCalledWith(DARK_MODE);
    expect(field()).toBeInTheDocument();
  });

  it("says when nothing is left to link", async () => {
    answerPart(search, []);
    await open(vi.fn());
    expect(
      screen.getByText("There is no other request to link.")
    ).toBeInTheDocument();
  });
});

describe("RequestFinder", () => {
  it("keeps the rows while it looks, and Enter waits for the new ones", async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    render(<RequestFinder onPick={onPick} organizationId={organizationId} />);
    await user.click(field());

    await user.keyboard("okta{Enter}");
    expect(screen.getByText("Dark mode")).toBeInTheDocument();
    expect(onPick).not.toHaveBeenCalled();

    await vi.waitFor(() =>
      expect(screen.queryByText("Dark mode")).not.toBeInTheDocument()
    );
    await user.keyboard("{Enter}");
    expect(onPick).toHaveBeenCalledWith(OKTA);
  });

  it("says so when nothing matches", async () => {
    const user = userEvent.setup();
    render(<RequestFinder onPick={vi.fn()} organizationId={organizationId} />);
    await user.type(field(), "saml");
    expect(
      await screen.findByText("No request matches this.")
    ).toBeInTheDocument();
  });

  it("starts with what a text is about, and offers a new request", async () => {
    const user = userEvent.setup();
    const onCreate = vi.fn();
    render(
      <RequestFinder
        about="okta"
        onCreate={onCreate}
        onPick={vi.fn()}
        organizationId={organizationId}
      />
    );
    expect(screen.getByText("Sign in with Okta")).toBeInTheDocument();
    expect(screen.queryByText("Dark mode")).not.toBeInTheDocument();

    await user.type(field(), "saml");
    await user.click(await screen.findByText("Create a new request"));
    expect(onCreate).toHaveBeenCalledWith("saml");
  });
});
