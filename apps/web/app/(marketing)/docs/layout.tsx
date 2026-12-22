import { DocsBar } from "@/components/docs/shell/docs-bar";
import { DOCS_MAIN_ID } from "@/components/docs/shell/docs-landmarks";
import { DocsMenu } from "@/components/docs/shell/docs-menu";

export default function DocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-background min-h-svh" data-scale="portal">
      <DocsBar />
      <div className="flex">
        <div className="sticky top-16 hidden h-[calc(100svh-4rem)] w-65 shrink-0 overflow-y-auto px-4 pt-4 pb-10 lg:block">
          <DocsMenu />
        </div>
        <main
          className="min-w-0 flex-1 outline-none"
          id={DOCS_MAIN_ID}
          tabIndex={-1}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
