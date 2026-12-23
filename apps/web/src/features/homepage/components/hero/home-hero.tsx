import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import Link from "next/link";
import { START_HREF } from "@/components/marketing/site-links";
import { PlayStage } from "@/features/homepage/components/hero/play/play-stage";

const HERO_TITLE_ID = "home-title";

/** The headline is plain HTML from the server, so it paints first. */
export function HomeHero() {
  return (
    <PlayStage labelledBy={HERO_TITLE_ID}>
      <div className="flex flex-col items-center gap-6 pt-[clamp(0.75rem,calc(1.5rem+(100svh-50rem)*0.2),1.5rem)] text-center sm:pt-[clamp(1rem,calc(2.75rem+(100svh-52rem)*0.2),2.75rem)]">
        <Heading
          className="[--text-display:min(calc(12.4vw-5px),calc(1.35rem+6.2vw),5.75rem,max(2.75rem,12svh))]"
          id={HERO_TITLE_ID}
          level={1}
          size="display"
        >
          <span className="block">A thousand users. </span>
          <span className="block">One place to listen.</span>
        </Heading>
        <div className="text-prose max-w-[34rem]">
          <Text as="p" size="body-lg">
            <span className="block">
              <span className="inline-block">
                Feedback, votes and a roadmap,
              </span>{" "}
              <span className="inline-block">right inside your app.</span>{" "}
            </span>
            <span className="block text-balance">
              When it ships, everyone who asked is told.
            </span>
          </Text>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <ButtonLink
            render={<Link href={START_HREF} />}
            size="lg"
            tone="primary"
            variant="solid"
          >
            Start for free
          </ButtonLink>
          <ButtonLink
            render={<Link href="#developers" />}
            size="lg"
            variant="surface"
          >
            See it in your app
          </ButtonLink>
        </div>
      </div>
    </PlayStage>
  );
}
