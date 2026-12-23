import { afterEach, describe, expect, it, vi } from "vitest";
import {
  button,
  cleanUp,
  idea,
  openBoard,
  refuse,
  stubBoard,
  submit,
} from "./board-harness";
import { typeInto } from "./survey-harness";

const BREAKOUT = `x" onmouseover="alert(1)" data-x='y`;
const VOTE = "/api/v1/feedback/vote";
const LIST = "/api/v1/feedback/list";
const COMMENTS = "/api/v1/feedback/comments";

afterEach(cleanUp);

describe("the list of ideas", () => {
  it("shows what people wrote as text, whatever they wrote", async () => {
    stubBoard({
      [LIST]: () =>
        Response.json({
          hasMore: false,
          items: [idea({ author: { name: BREAKOUT }, title: BREAKOUT })],
        }),
    });
    const { root } = await openBoard();

    expect(root.querySelector(".idea-title")?.textContent).toBe(BREAKOUT);
    expect(
      [...root.querySelectorAll("*")].filter(
        (element) =>
          element.hasAttribute("onmouseover") || element.hasAttribute("data-x")
      )
    ).toEqual([]);
  });

  it("says where an idea stands once the team picked it up", async () => {
    stubBoard({
      [LIST]: () =>
        Response.json({
          hasMore: false,
          items: [
            idea(),
            idea({
              id: "fb_2",
              organizationStatus: { name: "Up next" },
              status: "planned",
            }),
          ],
        }),
    });
    const { root } = await openBoard();

    expect(
      [...root.querySelectorAll(".stage")].map((stage) => stage.textContent)
    ).toEqual(["Up next"]);
  });

  it("loads the next page without repeating an idea that moved", async () => {
    const pages = [
      { hasMore: true, items: [idea(), idea({ id: "fb_2" })] },
      { hasMore: false, items: [idea({ id: "fb_2" }), idea({ id: "fb_3" })] },
    ];
    const { requestsTo } = stubBoard({
      [LIST]: ({ searchParams }) =>
        Response.json(pages[searchParams.has("offset") ? 1 : 0]),
    });
    const { root } = await openBoard();

    button(root, "Show more").click();
    await vi.waitFor(() =>
      expect(root.querySelectorAll("li.idea")).toHaveLength(3)
    );
    expect(requestsTo(LIST).at(-1)?.query.get("offset")).toBe("2");
    expect(root.textContent).not.toContain("Show more");
  });

  it("orders and searches on the whole board", async () => {
    const { requestsTo } = stubBoard({
      [LIST]: ({ searchParams }) =>
        Response.json({
          hasMore: false,
          items: searchParams.has("search") ? [] : [idea()],
        }),
    });
    const { root } = await openBoard();

    const order = root.querySelector("select");
    if (order) {
      order.value = "newest";
      order.dispatchEvent(new Event("change", { bubbles: true }));
    }
    expect(requestsTo(LIST).at(-1)?.query.get("sortBy")).toBe("newest");

    button(root, "Search ideas").click();
    expect(root.activeElement?.getAttribute("type")).toBe("search");
    typeInto(root.querySelector<HTMLInputElement>(".search"), "offline");
    await vi.waitFor(() =>
      expect(root.textContent).toContain("No idea matches “offline”")
    );

    button(root, "Share an idea").click();
    expect(root.querySelector<HTMLInputElement>("#idea-title")?.value).toBe(
      "offline"
    );
  });

  it("offers another try when the ideas do not load", async () => {
    let isDown = true;
    stubBoard({
      [LIST]: () =>
        isDown
          ? Response.json({ error: "Down" }, { status: 500 })
          : Response.json({ hasMore: false, items: [idea()] }),
    });
    const { root } = await openBoard();
    expect(root.querySelector('[role="alert"]')?.textContent).toContain(
      "The ideas didn’t load."
    );

    isDown = false;
    button(root, "Try again").click();
    await vi.waitFor(() => expect(root.textContent).toContain("Dark mode"));
  });

  it("invites the first idea on an empty board", async () => {
    stubBoard({
      [LIST]: () => Response.json({ hasMore: false, items: [] }),
    });
    const { root } = await openBoard();

    expect(root.textContent).toContain("No ideas yet");
    expect(root.querySelector("select")).toBeNull();
  });
});

describe("a vote", () => {
  const vote = (root: ShadowRoot) =>
    root.querySelector<HTMLButtonElement>("button.vote");

  it("counts at once, then says what Reflet counted", async () => {
    const answered: { with?: (response: Response) => void } = {};
    stubBoard({
      [VOTE]: () =>
        new Promise<Response>((resolve) => {
          answered.with = resolve;
        }),
    });
    const onVote = vi.fn();
    const { root } = await openBoard({ onVote });

    vote(root)?.click();
    expect(vote(root)?.getAttribute("aria-pressed")).toBe("true");
    expect(vote(root)?.getAttribute("aria-label")).toBe(
      "Vote for Dark mode, 48 votes"
    );

    await vi.waitFor(() => expect(answered.with).toBeDefined());
    answered.with?.(Response.json({ voteCount: 51, voted: true }));
    await vi.waitFor(() => expect(vote(root)?.textContent).toBe("51"));
    expect(onVote).toHaveBeenCalledWith("fb_1", true);
  });

  it("goes back when Reflet refuses it", async () => {
    stubBoard({ [VOTE]: refuse(500) });
    const { root } = await openBoard();

    vote(root)?.click();
    await vi.waitFor(() =>
      expect(root.querySelector('[role="alert"]')?.textContent).toBe(
        "Your vote didn’t go through. Try again."
      )
    );
    expect(vote(root)?.textContent).toBe("47");
    expect(vote(root)?.getAttribute("aria-pressed")).toBe("false");
  });

  it("asks a stranger to sign in, and shows them where", async () => {
    const { requestsTo } = stubBoard();
    const { root } = await openBoard({
      user: { id: "user_1" },
      userToken: undefined,
    });

    vote(root)?.click();
    expect(root.querySelector(".notice")?.textContent).toContain(
      "Sign in to vote for ideas."
    );
    await vi.waitFor(() =>
      expect(root.querySelector<HTMLAnchorElement>(".notice a")?.href).toBe(
        "https://reflet.test/acme"
      )
    );
    expect(requestsTo(VOTE)).toHaveLength(0);
  });

  it("gives a stranger one reason to sign in at a time", async () => {
    stubBoard();
    const { root } = await openBoard({ user: undefined, userToken: undefined });
    const notices = () =>
      [...root.querySelectorAll(".notice p")].map((text) => text.textContent);

    root.querySelector<HTMLElement>(".idea-open")?.click();
    await vi.waitFor(() => expect(notices()).toEqual(["Sign in to comment."]));
    vote(root)?.click();

    expect(notices()).toEqual(["Sign in to vote for ideas."]);
  });

  it("is only a count when the page turned voting off", async () => {
    stubBoard();
    const { root } = await openBoard({ features: { voting: false } });

    expect(vote(root)).toBeNull();
    expect(root.querySelector(".vote")?.textContent).toContain("47 votes");
  });
});

describe("an open idea", () => {
  it("shows the conversation, with who is on the team", async () => {
    stubBoard({
      [COMMENTS]: () =>
        Response.json([
          {
            author: { name: "Maya Chen" },
            body: "It’s in **January**.",
            createdAt: Date.now(),
            id: "c1",
            isTeam: true,
            replies: [
              {
                author: null,
                body: "Thanks",
                createdAt: Date.now(),
                id: "c2",
              },
            ],
          },
        ]),
    });
    const { root } = await openBoard();

    root.querySelector<HTMLButtonElement>(".idea-open")?.click();
    await vi.waitFor(() =>
      expect(root.querySelectorAll(".reply")).toHaveLength(2)
    );
    const [first, second] = root.querySelectorAll(".reply");
    expect(first?.textContent).toContain("Acme team");
    expect(first?.textContent).toContain("It’s in January.");
    expect(second?.textContent).toContain("Anonymous");
    expect(second?.textContent).not.toContain("Acme team");
  });

  it("keeps the place of a deleted comment that has answers", async () => {
    const createdAt = Date.now();
    stubBoard({
      "/api/v1/feedback/comments": () =>
        Response.json([
          {
            author: null,
            body: "Comment deleted",
            createdAt,
            deletedAt: createdAt,
            id: "c1",
            replies: [
              { author: { name: "Ada" }, body: "Me too", createdAt, id: "c2" },
            ],
          },
        ]),
    });
    const { root } = await openBoard();

    root.querySelector<HTMLButtonElement>(".idea-open")?.click();
    await vi.waitFor(() =>
      expect(root.querySelectorAll(".reply")).toHaveLength(2)
    );
    const [first, second] = root.querySelectorAll(".reply");
    expect(first?.textContent).toBe("Comment deleted");
    expect(first?.querySelector(".avatar")).toBeNull();
    expect(second?.textContent).toContain("Me too");
  });

  it("empties the field once a comment is posted, and not before", async () => {
    let isDown = true;
    stubBoard({
      "/api/v1/feedback/comment": () =>
        isDown
          ? Response.json({ error: "Down" }, { status: 500 })
          : Response.json({ commentId: "c1" }),
    });
    const { root } = await openBoard();
    root.querySelector<HTMLButtonElement>(".idea-open")?.click();
    const field = () => root.querySelector("textarea");
    await vi.waitFor(() => expect(field()).not.toBeNull());

    typeInto(field(), "Yes please");
    submit(root);
    await vi.waitFor(() =>
      expect(root.querySelector("#comment-error")?.textContent).toBe(
        "Your comment wasn’t posted. Try again."
      )
    );
    expect(field()?.value).toBe("Yes please");

    isDown = false;
    submit(root);
    await vi.waitFor(() => expect(field()?.value).toBe(""));
  });

  it("keeps a comment that was typed but not posted", async () => {
    stubBoard({
      "/api/v1/feedback/comment": () => Response.json({ commentId: "c1" }),
    });
    const { root, widget } = await openBoard();
    const field = () => root.querySelector("textarea");
    const openIdea = async () => {
      root.querySelector<HTMLButtonElement>(".idea-open")?.click();
      await vi.waitFor(() => expect(field()).not.toBeNull());
    };
    await openIdea();
    typeInto(field(), "Yes please");

    widget.close();
    widget.open();
    expect(field()?.value).toBe("Yes please");

    button(root, "Back").click();
    await openIdea();
    expect(field()?.value).toBe("Yes please");

    submit(root);
    await vi.waitFor(() => expect(field()?.value).toBe(""));
    button(root, "Back").click();
    await openIdea();
    expect(field()?.value).toBe("");
  });

  it("makes the comment field as tall as its text", async () => {
    vi.spyOn(
      HTMLTextAreaElement.prototype,
      "scrollHeight",
      "get"
    ).mockImplementation(function measure(this: HTMLTextAreaElement) {
      return this.value.split("\n").length * 22 + 18;
    });
    stubBoard({
      "/api/v1/feedback/comment": () => Response.json({ commentId: "c1" }),
    });
    const { root } = await openBoard();
    root.querySelector<HTMLButtonElement>(".idea-open")?.click();
    const field = () => root.querySelector("textarea");
    await vi.waitFor(() => expect(field()).not.toBeNull());

    typeInto(field(), "One\nTwo\nThree");
    expect(field()?.style.height).toBe("84px");

    submit(root);
    await vi.waitFor(() => expect(field()?.style.height).toBe("40px"));
  });

  it("goes back to the idea it came from", async () => {
    stubBoard();
    const { root } = await openBoard();

    root.querySelector<HTMLButtonElement>(".idea-open")?.click();
    expect(root.activeElement?.id).toBe("title");
    button(root, "Back").click();
    expect(root.activeElement?.className).toBe("idea-open");
  });
});
