import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Demand } from "@/components/request/vote/demand";
import { formatCount } from "@/components/request/vote/format-count";
import { LiftMark } from "@/components/request/vote/lift-mark";
import { LiftVote } from "@/components/request/vote/lift-vote";

const TITLE = "Dark mode for the dashboard";

describe("formatCount", () => {
  it("shortens without claiming more than there is", () => {
    expect(
      [0, 48, 999, 1000, 1290, 19_990, 2_400_000].map(formatCount)
    ).toEqual(["0", "48", "999", "1k", "1.2k", "19.9k", "2.4m"]);
    expect(formatCount(-3)).toBe("-3");
    expect(formatCount(-1500)).toBe("-1.5k");
  });
});

describe("LiftVote", () => {
  it("names the request and the count, and reports the vote", async () => {
    const onVotedChange = vi.fn();
    render(
      <LiftVote
        count={48}
        isVoted={false}
        onVotedChange={onVotedChange}
        title={TITLE}
      />
    );
    const vote = screen.getByRole("button", {
      name: `Vote for ${TITLE}, 48 votes`,
    });
    expect(vote).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(vote);
    expect(onVotedChange).toHaveBeenCalledWith(true);
  });

  it("takes the vote back from the keyboard", async () => {
    const onVotedChange = vi.fn();
    render(
      <LiftVote count={1} isVoted onVotedChange={onVotedChange} title={TITLE} />
    );
    const vote = screen.getByRole("button", {
      name: `Vote for ${TITLE}, 1 vote`,
    });
    expect(vote).toHaveAttribute("aria-pressed", "true");
    await userEvent.tab();
    expect(vote).toHaveFocus();
    await userEvent.keyboard(" ");
    expect(onVotedChange).toHaveBeenCalledWith(false);
  });

  it("asks signed-out people in instead of voting", async () => {
    const onSignInNeeded = vi.fn();
    const onVotedChange = vi.fn();
    render(
      <LiftVote
        count={48}
        isVoted={false}
        onSignInNeeded={onSignInNeeded}
        onVotedChange={onVotedChange}
        title={TITLE}
      />
    );
    const vote = screen.getByRole("button", { name: /^Sign in to vote for/ });
    expect(vote).not.toHaveAttribute("aria-pressed");
    await userEvent.click(vote);
    expect(onSignInNeeded).toHaveBeenCalledOnce();
    expect(onVotedChange).not.toHaveBeenCalled();
  });

  it("ignores clicks while pending or disabled", async () => {
    const onVotedChange = vi.fn();
    const { rerender } = render(
      <LiftVote
        count={48}
        isPending
        isVoted
        onVotedChange={onVotedChange}
        title={TITLE}
      />
    );
    await userEvent.click(screen.getByRole("button"));
    rerender(
      <LiftVote
        count={48}
        disabledReason="Voting is closed."
        isDisabled
        isVoted={false}
        onVotedChange={onVotedChange}
        title={TITLE}
      />
    );
    await userEvent.click(screen.getByRole("button"));
    expect(onVotedChange).not.toHaveBeenCalled();
  });

  it("rolls to the new count and keeps the same button", () => {
    const { rerender } = render(
      <LiftVote count={48} isVoted={false} title={TITLE} />
    );
    const vote = screen.getByRole("button");
    rerender(<LiftVote count={49} isVoted title={TITLE} />);
    expect(screen.getByRole("button")).toBe(vote);
    expect(screen.getByText("49")).not.toHaveAttribute("aria-hidden");
    expect(screen.getByText("48")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("LiftMark", () => {
  it("reads the whole count when the picture shortens it", () => {
    render(<LiftMark count={1290} />);
    expect(screen.getByText("1.2k")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("1,290 votes")).toBeInTheDocument();
  });
});

describe("Demand", () => {
  it("draws the bar only when somebody voted against", () => {
    const { container, rerender } = render(
      <Demand votesAgainst={0} votesFor={31} />
    );
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.getByText("31 votes")).toBeInTheDocument();
    rerender(<Demand votesAgainst={4} votesFor={52} />);
    expect(container.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("48 votes, 52 for, 4 against")).toBeInTheDocument();
  });

  it("spells both sides out when it is wide", () => {
    render(<Demand layout="wide" votesAgainst={4} votesFor={52} />);
    expect(screen.getByText("52 for")).toBeInTheDocument();
    expect(screen.getByText("4 against")).toBeInTheDocument();
  });
});
