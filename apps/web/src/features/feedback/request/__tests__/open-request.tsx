import { Toaster } from "@ctrl-ui/react/ui/toast";
import { api } from "@reflet/backend/convex/_generated/api";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createStore, Provider } from "jotai";
import { RequestPage } from "@/features/feedback/request/request-page";
import type { Reply } from "@/features/feedback/request/thread/replies";
import { answerWorkspace } from "@/features/feedback/testing/answer-workspace";
import { reach } from "@/features/feedback/testing/reach";
import { detail } from "@/features/feedback/testing/requests";
import type { RequestDetail } from "@/features/feedback/workspace/types";
import { toId } from "@/lib/convex-helpers";
import { answer } from "@/testing/fake-convex";

interface Opened {
  isPublic?: boolean;
  replies?: Reply[];
  request?: Partial<RequestDetail>;
  role?: "member" | "owner";
}

interface OpenOptions extends Opened {
  /** For a second visit in the same tab. */
  store?: ReturnType<typeof createStore>;
}

/** What the server knows of "Dark theme for reports", for the owner. */
export const answerRequest = ({
  isPublic,
  replies = [],
  request = {},
  role = "owner",
}: Opened = {}): void => {
  answerWorkspace({ isPublic, role });
  answer(api.feedback.queries.resolveId, ({ id }) => toId("feedback", id));
  answer(api.feedback.queries.get, detail({ role, ...request }));
  answer(api.feedback.comments.list, replies);
  answer(api.feedback.screenshots.getByFeedback, []);
  answer(api.feedback.subscriptions.isSubscribed, false);
  answer(api.notifications.reach.forRequest, reach());
};

/** The page of "Dark theme for reports", as the owner unless said. */
export const openRequest = ({
  store = createStore(),
  ...opened
}: OpenOptions = {}) => {
  answerRequest(opened);
  render(
    <Provider store={store}>
      <RequestPage requestParam="dark" slug="acme" />
      <Toaster />
    </Provider>
  );
  return store;
};

export const openMenu = async () => {
  await userEvent.click(
    screen.getByRole("button", { name: "More for this request" })
  );
  return within(await screen.findByRole("menu"));
};

export const replyField = () =>
  screen.getByRole("textbox", { name: "Message" });
