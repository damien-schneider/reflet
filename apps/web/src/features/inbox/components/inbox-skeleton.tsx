import { Heading } from "@ctrl-ui/react/ui/typography";
import { ListSkeleton } from "@/components/list/list-skeleton";
import { SplitPage } from "@/components/page/split-page";
import { ConversationSkeleton } from "@/features/inbox/components/conversation/conversation-skeleton";

const goNowhere = () => undefined;

/** The page before anybody knows who is asking. */
export function InboxSkeleton() {
  return (
    <SplitPage
      list={<ListSkeleton label="Loading the inbox" shape="message" />}
      listHead={
        <div className="flex min-h-7.5 items-center">
          <Heading level={2} size="heading-3">
            Conversations
          </Heading>
        </div>
      }
      listLabel="Conversations"
      onBack={goNowhere}
      showDetail={false}
    >
      <ConversationSkeleton />
    </SplitPage>
  );
}
