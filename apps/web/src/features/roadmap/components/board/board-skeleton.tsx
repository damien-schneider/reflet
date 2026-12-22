import { Skeleton } from "@ctrl-ui/react/ui/skeleton";

const LANES = [
  { cards: ["one", "two", "three"], id: "first" },
  { cards: ["one", "two"], id: "second" },
  { cards: ["one", "two"], id: "third" },
  { cards: ["one"], id: "fourth" },
] as const;

/** The board at its final size, before the first request is in. */
export function BoardSkeleton() {
  return (
    <div
      aria-busy="true"
      className="animate-in fade-in fill-mode-backwards flex min-h-120 grow basis-0 gap-5 overflow-hidden delay-100 duration-200 motion-reduce:animate-none"
      role="status"
    >
      <span className="sr-only">Loading the roadmap</span>
      {LANES.map(({ cards, id }) => (
        <div
          className="border-line flex max-w-100 flex-1 flex-col gap-4 ps-5 not-first:border-s first:ps-0 max-md:w-[calc(100vw-5rem)] max-md:flex-none md:min-w-62.5"
          key={id}
        >
          <div className="flex h-7.5 items-center">
            <Skeleton className="h-3 w-24" />
          </div>
          <div className="flex flex-col gap-2.5">
            {cards.map((card) => (
              <div
                className="bg-card shadow-raised flex h-32 flex-col gap-3 rounded-xl px-4 py-4.5"
                key={card}
              >
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-2 w-2/3" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
