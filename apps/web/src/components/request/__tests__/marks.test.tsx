import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RequestLinkRow } from "@/components/request/request-link-row";
import { SimilarFlag } from "@/components/request/similar-flag";
import { VisibilityMark } from "@/components/request/visibility-mark";
import { LiftVote } from "@/components/request/vote/lift-vote";

describe("RequestLinkRow", () => {
  it("links the title and reads the votes and the stage", () => {
    render(
      <RequestLinkRow
        href="/acme/feedback/dark-mode"
        stageName="On the list"
        status="planned"
        title="Dark mode"
        voteCount={48}
      />
    );
    expect(screen.getByRole("link", { name: "Dark mode" })).toHaveAttribute(
      "href",
      "/acme/feedback/dark-mode"
    );
    expect(screen.getByText("48 votes")).toBeInTheDocument();
    expect(screen.getByText("On the list")).toBeInTheDocument();
  });

  it("keeps the vote button outside the link", () => {
    render(
      <RequestLinkRow
        href="/a"
        stageName="On the list"
        status="planned"
        title="Dark mode"
        vote={<LiftVote count={48} isVoted={false} title="Dark mode" />}
        voteCount={48}
      />
    );
    expect(
      screen.getByRole("button", { name: /^Vote for/ }).closest("a")
    ).toBeNull();
  });
});

describe("SimilarFlag", () => {
  it("opens the comparison", async () => {
    const onCompare = vi.fn();
    render(<SimilarFlag onCompare={onCompare} title="Dark mode" />);
    await userEvent.click(
      screen.getByRole("button", {
        name: "Looks like Dark mode. Compare them.",
      })
    );
    expect(onCompare).toHaveBeenCalledOnce();
  });

  it("is text when there is nothing to open", () => {
    render(<SimilarFlag title="Dark mode" />);
    expect(screen.getByText("Looks like Dark mode")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("VisibilityMark", () => {
  it("keeps its name when only the icon shows", () => {
    render(
      <>
        <VisibilityMark visibility="team_only" />
        <VisibilityMark showLabel={false} visibility="waiting_approval" />
      </>
    );
    expect(screen.getByText("Team only")).toBeInTheDocument();
    expect(screen.getByText("Waiting for approval")).toHaveClass("sr-only");
  });
});
