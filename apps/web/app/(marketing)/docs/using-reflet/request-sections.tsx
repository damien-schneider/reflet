import { START_PAGES } from "@/components/docs/catalogue/start-pages";
import { DocsSection } from "@/components/docs/page/docs-section";
import { DocsNote, DocsText } from "@/components/docs/prose/docs-prose";

const PAGE = START_PAGES.usingReflet;

export function ReviewSection() {
  return (
    <DocsSection id="review" page={PAGE}>
      <DocsText>
        Open a request to answer it, give it an owner, and set its stage,
        priority, tags and date. Reflet can suggest tags. You have the last
        word.
      </DocsText>
      <DocsText>
        Similar requests shows the ones that may ask for the same thing. Merge
        them to count their votes together, or keep them apart.
      </DocsText>
      <DocsText>
        If you turned on Approve requests first in Settings, General, new
        requests wait in Review until an owner or admin approves them. A
        rejected request goes to Trash. A request marked as internal never
        reaches your portal, approved or not.
      </DocsText>
      <DocsNote>
        Your portal shows every approved request that is not internal, with its
        public comments. Keep private information out of both.
      </DocsNote>
      <DocsText>
        Trash keeps a deleted request for 30 days. Owners and admins can restore
        it, or delete it for good.
      </DocsText>
    </DocsSection>
  );
}

export function PlanSection() {
  return (
    <DocsSection id="plan" page={PAGE}>
      <DocsText>
        Roadmap shows requests by stage. Drag a card to the next stage, and
        everyone who voted can see it move. You can rename the stages and add
        your own. Behind each one is one of six states: open, under review,
        planned, in progress, completed or closed.
      </DocsText>
      <DocsText>
        A milestone groups the requests that ship together, with a time frame
        and a date if you have one. You decide which milestones your portal
        shows.
      </DocsText>
      <DocsText>
        Developers, GitHub connects a repository. Issues become requests, and
        requests become issues. Write `fixes reflet:` and the request ID in a
        pull request, and merging it marks the request as shipped.
      </DocsText>
      <DocsText>
        A coding agent can take requests from the same board. Set it up in
        Developers, Agents and CLI, and read the [CLI guide](/docs/cli).
      </DocsText>
    </DocsSection>
  );
}
