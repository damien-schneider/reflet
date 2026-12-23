import { Heading } from "@ctrl-ui/react/ui/typography";
import { ScrollFade } from "@/components/page/scroll-fade";

interface PreviewPageProps {
  /** A TopBar. Its actions stay in reach over the preview. */
  bar: React.ReactNode;
  /** The controls. */
  children: React.ReactNode;
  preview: React.ReactNode;
  /** Names the preview for a screen reader. */
  previewLabel: string;
  title: string;
}

/**
 * Controls in a narrow column, what they change beside it. Below 1024px the
 * preview comes after the controls and the page scrolls as one.
 */
export function PreviewPage({
  bar,
  children,
  preview,
  previewLabel,
  title,
}: PreviewPageProps) {
  return (
    <div className="bg-background relative flex min-h-0 min-w-0 flex-1 flex-col max-lg:overflow-y-auto lg:flex-row">
      <div className="sticky top-0 z-(--z-sticky) lg:absolute lg:inset-x-0">
        <div className="relative lg:w-112">
          <ScrollFade edge="top" />
        </div>
        <div className="relative">{bar}</div>
      </div>
      <div className="flex shrink-0 flex-col gap-6 px-5 pt-6 pb-12 lg:w-112 lg:overflow-y-auto lg:ps-10 lg:pe-8 lg:pt-20">
        <Heading level={1} size="heading-2">
          {title}
        </Heading>
        {children}
      </div>
      <section
        aria-label={previewLabel}
        className="bg-hover flex min-h-[80svh] min-w-0 flex-1 flex-col lg:min-h-0 lg:pt-14"
      >
        {preview}
      </section>
    </div>
  );
}
