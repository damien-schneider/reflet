import { ProductIcon } from "@/components/brand/product-icon";
import { PersonAvatar } from "@/components/person/person-avatar";
import type { RowMark } from "@/features/command-palette/lib/rows/search-row";

interface SearchMarkProps {
  isActive: boolean;
  mark: RowMark;
}

/** What kind of thing a row is. A person is shown by their face. */
export function SearchMark({ isActive, mark }: SearchMarkProps) {
  if (mark.kind === "person") {
    return <PersonAvatar person={mark.person} size={24} />;
  }
  return (
    <span
      className={
        isActive
          ? "text-foreground flex size-6 shrink-0 items-center justify-center"
          : "text-muted-foreground flex size-6 shrink-0 items-center justify-center"
      }
    >
      {mark.kind === "product" ? (
        <ProductIcon active={isActive} className="size-5" name={mark.name} />
      ) : (
        <mark.icon aria-hidden="true" className="size-4.5" />
      )}
    </span>
  );
}
