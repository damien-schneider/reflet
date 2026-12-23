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
  /** One Button: solid when it fills this list, surface when it leads away. */
  action?: React.ReactNode;
  children?: React.ReactNode;
  /** Layout only. It takes the room that is left and centres in it by itself. */
  className?: string;
  /** One sentence: what will be here, or why nothing matches. */
  description?: React.ReactNode;
  /** 1 when it is the whole page. */
  headingLevel?: 1 | 2;
  /** What the list is made of, in the tile every empty state has. */
  icon: React.ReactNode;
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
        <EmptyMedia>{icon}</EmptyMedia>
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
