import { Skeleton } from "@ctrl-ui/react/ui/skeleton";

/** As many as everybody sees: the rest joins once the role is known. */
const GROUPS = [
  ["search"],
  ["feedback", "surveys"],
  ["roadmap"],
  ["changelog", "status"],
] as const;
const FOOT = ["notifications", "developers", "settings"] as const;

function TileSkeleton() {
  return (
    <span className="grid size-9 place-items-center">
      <Skeleton className="size-5" />
    </span>
  );
}

export function RailSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex h-full w-full flex-col items-center gap-1.5 pt-3.5 pb-3.5"
    >
      <Skeleton className="mb-3 size-8" />
      <div className="flex min-h-0 flex-1 flex-col gap-7.5 overflow-hidden">
        {GROUPS.map((group) => (
          <div className="flex flex-col gap-1.5" key={group[0]}>
            {group.map((tile) => (
              <TileSkeleton key={tile} />
            ))}
          </div>
        ))}
      </div>
      {FOOT.map((tile) => (
        <TileSkeleton key={tile} />
      ))}
      <Skeleton className="size-7" shape="circle" />
    </div>
  );
}
