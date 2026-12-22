import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@ctrl-ui/react/ui/empty";

interface EmptyStateProps {
  /** One Button. The thing that fills this list. */
  action?: React.ReactNode;
  children?: React.ReactNode;
  /** Layout only, e.g. "flex-1" to centre in the page. */
  className?: string;
  /** One sentence: what will be here, or why nothing matches. */
  description?: React.ReactNode;
  icon?: React.ReactNode;
  title: string;
}

export function EmptyState({
  action,
  children,
  className,
  description,
  icon,
  title,
}: EmptyStateProps) {
  return (
    <Empty className={className}>
      <EmptyHeader>
        {icon ? <EmptyMedia>{icon}</EmptyMedia> : null}
        <EmptyTitle render={<h2>{title}</h2>} />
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
