import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { RefletMark } from "@/components/brand/reflet-mark";

interface OutsidePageProps {
  children?: React.ReactNode;
  /** One sentence or two: what is asked, or what happened. */
  description: React.ReactNode;
  /** Whose page it is. Reflet's own mark without one. */
  mark?: React.ReactNode;
  title: string;
}

/** A page of its own, before the frame: one question in the middle. */
export function OutsidePage({
  children,
  description,
  mark,
  title,
}: OutsidePageProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-16">
      <div className="flex w-full max-w-md flex-col gap-8">
        <header className="flex flex-col gap-3">
          <span className="mb-3 flex">
            {mark ?? <RefletMark className="size-10" />}
          </span>
          <Heading
            className="text-balance wrap-anywhere"
            level={1}
            size="display"
          >
            {title}
          </Heading>
          <Text as="p" className="text-pretty wrap-anywhere" tone="muted">
            {description}
          </Text>
        </header>
        {children}
      </div>
    </main>
  );
}
