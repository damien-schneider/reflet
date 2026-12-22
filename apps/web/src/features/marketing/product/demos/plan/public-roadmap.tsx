import { Heading, Text } from "@ctrl-ui/react/ui/typography";
import { StageIcon } from "@/components/request/stage/stage-icon";
import { LiftMark } from "@/components/request/vote/lift-mark";
import type { RoadmapCard } from "@/features/marketing/product/demos/plan/roadmap-example";
import {
  MOVING_CARD,
  PUBLIC_LANES,
} from "@/features/marketing/product/demos/plan/roadmap-example";
import type { StageStatus } from "@/lib/stage";

const LANDING_CLASS =
  "transition-[opacity,translate] duration-(--duration-slow) ease-emphasized starting:-translate-y-2 starting:opacity-0 motion-reduce:transition-none";

function PublicCard({ card }: { card: RoadmapCard }) {
  return (
    <div className="bg-card shadow-raised flex flex-col gap-2 rounded-xl p-3.5">
      <Text className="text-pretty" size="label" weight="medium">
        {card.title}
      </Text>
      <LiftMark count={card.votes} />
    </div>
  );
}

/** The roadmap your customers see. It follows the stage you set. */
export function PublicRoadmap({ status }: { status: StageStatus }) {
  const isOnRoadmap = PUBLIC_LANES.some((lane) => lane.status === status);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Heading level={3} size="heading-4" weight="semibold">
          What your customers see
        </Heading>
        <Text as="p" className="min-h-10 text-pretty" size="label" tone="muted">
          {isOnRoadmap
            ? "They see it move while you do it. Nobody has to reload."
            : `“${MOVING_CARD.title}” isn’t planned yet, so it waits under “Still in review”.`}
        </Text>
      </div>
      <div className="grid gap-x-4 gap-y-6 sm:min-h-52 sm:grid-cols-3">
        {PUBLIC_LANES.map((lane) => (
          <section className="flex flex-col gap-3" key={lane.status}>
            <h4>
              <StageIcon status={lane.status} />
            </h4>
            {lane.status === status ? (
              <div className={LANDING_CLASS}>
                <PublicCard card={MOVING_CARD} />
              </div>
            ) : null}
            {lane.cards.map((card) => (
              <PublicCard card={card} key={card.id} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
