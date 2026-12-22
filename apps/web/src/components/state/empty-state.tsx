import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@ctrl-ui/react/ui/empty";
import { Text } from "@ctrl-ui/react/ui/typography";

interface EmptyStateProps {
  /** One Button. The thing that fills this list. */
  action?: React.ReactNode;
  children?: React.ReactNode;
  /** Layout only, e.g. "flex-1" to centre in the page. */
  className?: string;
  /** One sentence: what will be here, or why nothing matches. */
  description?: React.ReactNode;
  /** 1 when it is the whole page. */
  headingLevel?: 1 | 2;
  icon?: React.ReactNode;
  title: string;
}

export function EmptyState({
  action,
  children,
  className,
  description,
  headingLevel = 2,
  icon,
  title,
}: EmptyStateProps) {
  return (
    <Empty className={className}>
      <EmptyHeader>
        {icon ? <EmptyMedia>{icon}</EmptyMedia> : null}
        <EmptyTitle
          render={
            headingLevel === 1 ? (
              <h1>
                <Text as="span" className="text-balance" size="heading-2">
                  {title}
                </Text>
              </h1>
            ) : (
              <h2>{title}</h2>
            )
          }
        />
        {description ? (
          <EmptyDescription>{description}</EmptyDescription>
        ) : null}
      </EmptyHeader>
      {action || children ? (
        <EmptyContent>
          {action}
          {children}
        </EmptyContent>
      ) : null}
    </Empty>
  );
}
