import { Text } from "@ctrl-ui/react/ui/typography";

/** The letter that opens this section, shown while G waits for it. */
export function GoKeyMark({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="bg-graphite text-cream animate-in zoom-in-75 fade-in absolute -end-1 -bottom-1 grid size-4 place-items-center rounded-[4px] uppercase duration-150 motion-reduce:animate-none"
    >
      <Text as="span" size="micro" weight="semibold">
        {children}
      </Text>
    </span>
  );
}
