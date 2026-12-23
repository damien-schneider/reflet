/** `?problem=refused` on the GitHub page: why the way to GitHub ended early. */
export const CONNECT_PROBLEM_PARAM = "problem";

const PROBLEM_TEXT = {
  failed:
    "GitHub didn’t connect. Try again with an account that can open the repository.",
  needs_owner:
    "GitHub asked an owner of your organization to approve Reflet. Connect again once they have.",
  not_set_up:
    "This server has no GitHub App yet. Whoever runs it adds one first, then you can connect.",
  refused: "You stopped on GitHub, so nothing is connected.",
} as const;

export type ConnectProblem = keyof typeof PROBLEM_TEXT;

const isConnectProblem = (code: string): code is ConnectProblem =>
  Object.hasOwn(PROBLEM_TEXT, code);

export const connectProblemText = (code: string | null): string | null =>
  code !== null && isConnectProblem(code) ? PROBLEM_TEXT[code] : null;
