import { cn } from "@ctrl-ui/react/lib/cn";
import {
  PageActions,
  PageBody,
  PageHeader,
  PageLayout,
  PageTitle,
} from "@ctrl-ui/react/ui/page-layout";
import { Skeleton } from "@ctrl-ui/react/ui/skeleton";
import { Text } from "@ctrl-ui/react/ui/typography";
import { ScrollPane } from "@/components/page/pane/scroll-pane";

/** 960 for lists, 720 for forms and text, or every pixel for a board. */
const WIDTH_CLASS = {
  list: "[--cui-page-layout-article-size:60rem]",
  reading: "[--cui-page-layout-article-size:45rem]",
  wide: "[--cui-page-layout-article-size:100%] md:[--cui-page-layout-padding-inline:2.5rem]",
} as const;

interface PageProps {
  actions?: React.ReactNode;
  /** A TopBar, for a page that lives inside a section such as Settings. */
  bar?: React.ReactNode;
  children: React.ReactNode;
  /** A line under the summary, e.g. the address of the public page. */
  meta?: React.ReactNode;
  /** What is going on here, in one sentence. `null` while it loads. */
  summary?: React.ReactNode;
  title: React.ReactNode;
  viewportRef?: React.Ref<HTMLDivElement>;
  width?: keyof typeof WIDTH_CLASS;
}

function PageSummary({ summary }: Pick<PageProps, "summary">) {
  if (summary === null) {
    return (
      <Text
        as="div"
        className="flex h-lh items-center"
        data-slot="summary-skeleton"
      >
        <Skeleton className="h-3 w-64 max-w-full" />
      </Text>
    );
  }
  return summary ? (
    <Text as="p" className="text-pretty" tone="muted">
      {summary}
    </Text>
  ) : null;
}

/** The frame of every list and settings page: a title, a sentence, the content. */
export function Page({
  actions,
  bar,
  children,
  meta,
  summary,
  title,
  viewportRef,
  width = "list",
}: PageProps) {
  const hasIntro = summary !== undefined || Boolean(meta);

  return (
    <PageLayout
      className={cn(
        WIDTH_CLASS[width],
        bar && "[--cui-page-layout-header-start-gap:0px]"
      )}
      scroll="none"
    >
      <ScrollPane bar={bar} isPage viewportRef={viewportRef}>
        <PageHeader>
          <PageTitle>{title}</PageTitle>
          {hasIntro ? (
            <div className="flex flex-col gap-1.5 [grid-area:description]">
              <PageSummary summary={summary} />
              {meta}
            </div>
          ) : null}
          {actions ? (
            <PageActions
              className={cn("flex-wrap", meta && "md:mt-3.75 md:self-start")}
            >
              {actions}
            </PageActions>
          ) : null}
        </PageHeader>
        <PageBody className="flex-1" contentClassName="flex flex-col">
          {children}
        </PageBody>
      </ScrollPane>
    </PageLayout>
  );
}
