import { api } from "@reflet/backend/convex/_generated/api";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConvexError } from "convex/values";
import { createStore, Provider } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HostedSurvey } from "@/features/surveys/components/link/hosted-survey";
import type { OpenLink } from "@/features/surveys/lib/respond/link-types";
import { toId } from "@/lib/convex-helpers";
import {
  allSent,
  answer,
  refuse,
  resetConvex,
  sentTo,
} from "@/testing/fake-convex";

vi.mock("convex/react", () => import("@/testing/fake-convex"));

const link = api.surveys.link;
const RESPONSE = toId("surveyResponses", "response_1");

const STARTED = { answers: [], responseId: RESPONSE };

const organization: OpenLink["organization"] = {
  isPublic: true,
  logo: undefined,
  name: "Acme",
  portal: {
    corners: 14,
    cover: "none",
    coverUrl: null,
    font: "instrument_sans",
    headline: "What could we improve?",
    spacing: 12,
  },
  primaryColor: undefined,
  slug: "acme",
};

const open: OpenLink = {
  alreadyCompleted: false,
  availability: "open",
  organization,
  survey: {
    _id: toId("surveys", "survey_1"),
    display: { frequency: "once" },
    endings: [
      {
        buttonLabel: "Open Acme",
        buttonUrl: "https://acme.example",
        id: "end",
        title: "Thank you",
      },
    ],
    questions: [
      {
        _id: toId("surveyQuestions", "q1"),
        config: { choices: ["Planning", "Reports"] },
        order: 0,
        required: true,
        title: "What do you use Acme for?",
        type: "single_choice",
      },
      {
        _id: toId("surveyQuestions", "q2"),
        order: 1,
        required: false,
        title: "What would you change?",
        type: "text",
      },
    ],
    title: "Internal name of the survey",
    triggerType: "manual",
  },
};

const heading = (name: string | RegExp) =>
  screen.findByRole("heading", { level: 1, name });

beforeEach(() => {
  resetConvex();
  window.sessionStorage.clear();
  answer(link.start, STARTED);
  answer(link.complete, { endingId: "end" });
});

describe("a link that takes no answers", () => {
  it("tells respondents when a scheduled survey opens", () => {
    answer(link.get, {
      availability: "closed",
      closure: "not_started",
      opensAt: new Date(2031, 4, 12, 9, 30).getTime(),
      organization,
    });
    render(<HostedSurvey surveyId="survey_1" />);

    expect(
      screen.getByRole("heading", { name: /This survey opens on .*2031/ })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Acme" })).toHaveAttribute(
      "href",
      "/acme"
    );
  });

  it("says a survey that hit its response limit is full, not broken", () => {
    answer(link.get, {
      availability: "closed",
      closure: "full",
      opensAt: undefined,
      organization,
    });
    render(<HostedSurvey surveyId="survey_1" />);

    expect(
      screen.getByRole("heading", { name: "This survey is full" })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to Acme" })).toHaveAttribute(
      "href",
      "/acme"
    );
  });

  it("does not ask twice", () => {
    answer(link.get, { ...open, alreadyCompleted: true });
    render(<HostedSurvey surveyId="survey_1" />);

    expect(
      screen.getByRole("heading", { name: "You already answered this survey" })
    ).toBeInTheDocument();
    expect(allSent()).toEqual([]);
  });

  it("names nobody when the link leads nowhere", () => {
    answer(link.get, null);
    render(<HostedSurvey surveyId="survey_1" />);

    expect(
      screen.getByRole("heading", { name: "This survey isn’t available" })
    ).toBeInTheDocument();
    expect(screen.queryByText("Acme")).not.toBeInTheDocument();
  });

  it("has no way into a private portal", () => {
    answer(link.get, {
      availability: "closed",
      closure: "ended",
      opensAt: undefined,
      organization: { ...organization, isPublic: false },
    });
    render(<HostedSurvey surveyId="survey_1" />);

    expect(screen.getByText("Acme")).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});

describe("answering a survey", () => {
  it("shows the first question before the browser has loaded anything", () => {
    render(<HostedSurvey seed={open} surveyId="survey_1" />);

    expect(
      screen.getByRole("heading", { name: "What do you use Acme for?" })
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Internal name of the survey")
    ).not.toBeInTheDocument();
  });

  it("goes on after one tap, takes text, and thanks at the end", async () => {
    answer(link.get, open);
    render(<HostedSurvey surveyId="survey_1" />);

    await userEvent.click(
      await screen.findByRole("button", { name: "Reports" })
    );
    await heading("What would you change?");
    expect(sentTo(link.answer)).toEqual([
      { questionId: "q1", responseId: RESPONSE, value: "Reports" },
    ]);

    const field = screen.getByRole("textbox", {
      name: "What would you change?",
    });
    expect(field).toHaveFocus();
    await userEvent.type(field, "The{Enter}export");
    expect(field).toHaveValue("The\nexport");
    await userEvent.keyboard("{Control>}{Enter}{/Control}");

    await heading("Thank you");
    expect(sentTo(link.complete)).toEqual([{ responseId: RESPONSE }]);
    expect(screen.getByRole("link", { name: "Open Acme" })).toHaveAttribute(
      "href",
      "https://acme.example"
    );
  });

  it("answers from the keyboard, waits for Enter, and can go back", async () => {
    answer(link.get, open);
    render(<HostedSurvey surveyId="survey_1" />);
    const planning = await screen.findByRole("button", { name: "Planning" });

    fireEvent.keyDown(document.body, { key: "Enter" });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This question needs an answer."
    );

    fireEvent.keyDown(document.body, { key: "1" });
    await waitFor(() =>
      expect(planning).toHaveAttribute("aria-pressed", "true")
    );
    fireEvent.keyDown(document.body, { key: "Enter" });
    await heading("What would you change?");

    await userEvent.click(
      screen.getByRole("button", { name: "Previous question" })
    );
    await heading("What do you use Acme for?");
    expect(screen.getByRole("button", { name: "Planning" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("says why the server refused, and offers a retry only when it can help", async () => {
    answer(link.get, open);
    refuse(link.start, new ConvexError("This survey just closed."));
    const { unmount } = render(<HostedSurvey surveyId="survey_1" />);
    await heading("This survey just closed.");
    expect(
      screen.queryByRole("button", { name: "Try again" })
    ).not.toBeInTheDocument();
    unmount();

    refuse(link.start);
    render(<HostedSurvey surveyId="survey_1" />);
    const retry = await screen.findByRole("button", { name: "Try again" });
    answer(link.start, STARTED);
    await userEvent.click(retry);
    await heading("What do you use Acme for?");
  });
});

describe("coming back to a survey", () => {
  const carryOn = () =>
    answer(link.start, {
      answers: [
        { questionId: toId("surveyQuestions", "q1"), value: "Reports" },
      ],
      responseId: RESPONSE,
    });
  /** A store of its own, as a page that was loaded again has. */
  const openPage = () =>
    render(
      <Provider store={createStore()}>
        <HostedSurvey surveyId="survey_1" />
      </Provider>
    );

  it("goes on where they left, with what they were writing", async () => {
    answer(link.get, open);
    const { unmount } = openPage();
    await userEvent.click(
      await screen.findByRole("button", { name: "Reports" })
    );
    await heading("What would you change?");
    expect(screen.queryByText(/Welcome back/)).not.toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox"), "The exp");
    unmount();

    carryOn();
    openPage();
    await heading("What would you change?");
    expect(
      screen.getByText("Welcome back. Your earlier answers are saved.")
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("The exp");
    expect(screen.getByRole("textbox")).not.toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Send answers" }));
    await heading("Thank you");
    expect(sentTo(link.answer).at(-1)).toMatchObject({ value: "The exp" });
    expect(window.sessionStorage.getItem("reflet:unsent-survey-answers")).toBe(
      "{}"
    );
  });
});

describe("an answer that takes its time", () => {
  const sending = async () => {
    answer(link.get, open);
    answer(link.answer, () => new Promise(() => undefined));
    render(<HostedSurvey surveyId="survey_1" />);
    await userEvent.click(
      await screen.findByRole("button", { name: "Reports" })
    );
    await waitFor(() => expect(sentTo(link.answer)).toHaveLength(1));
  };

  it("says that it is offline, and that the answer still goes out", async () => {
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    await sending();
    expect(
      screen.getByText("You’re offline. Your answer is sent when you’re back.")
    ).toBeInTheDocument();

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    fireEvent(window, new Event("online"));
    expect(screen.queryByText(/You’re offline/)).not.toBeInTheDocument();
  });

  it("asks for patience only once the answer is late", async () => {
    await sending();
    expect(screen.queryByText(/Still sending/)).not.toBeInTheDocument();
    expect(
      await screen.findByText(
        "Still sending. Keep this page open.",
        undefined,
        { timeout: 3000 }
      )
    ).toBeInTheDocument();
  });
});
