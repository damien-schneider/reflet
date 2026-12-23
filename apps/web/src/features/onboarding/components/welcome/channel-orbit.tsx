import { cn } from "@ctrl-ui/react/lib/cn";
import { Text } from "@ctrl-ui/react/ui/typography";
import { GithubMark } from "@/components/brand/github-mark";
import { ProductIcon } from "@/components/brand/product-icon";
import type { ProductIconName } from "@/components/brand/product-icon-shapes";
import type { SwitchId } from "@/features/onboarding/lib/channels";
import { OrgAvatar } from "@/features/organizations/components/org-avatar";

const SIZE = 488;

const RINGS = [
  { opacity: 0.14, radius: 96 },
  { opacity: 0.14, radius: 170 },
  { opacity: 0.07, radius: 243.5 },
] as const;

interface OrbitMark {
  icon: ProductIconName | "github";
  /** Lights up with this switch. Without one it waits to be set up. */
  switchId?: SwitchId;
  /** From the centre of the rings. */
  x: number;
  y: number;
}

const MARKS: readonly OrbitMark[] = [
  { icon: "feedback", switchId: "portal", x: 0, y: -96 },
  { icon: "roadmap", switchId: "portal", x: -83, y: 48 },
  { icon: "inbox", switchId: "support", x: 83, y: 48 },
  { icon: "changelog", switchId: "portal", x: 139, y: -98 },
  { icon: "surveys", x: -139, y: -98 },
  { icon: "github", x: -98, y: 139 },
  { icon: "status", x: 98, y: 139 },
];

const toPercent = (offset: number): string => `${50 + (offset / SIZE) * 100}%`;

function Mark({ isLit, mark }: { isLit: boolean; mark: OrbitMark }) {
  return (
    <span
      className="bg-graphite absolute grid size-8 -translate-1/2 place-items-center rounded-full"
      style={{ left: toPercent(mark.x), top: toPercent(mark.y) }}
    >
      <span
        className={cn(
          "transition-[opacity,scale] duration-240 ease-out motion-reduce:transition-none",
          isLit ? "scale-100 opacity-100" : "scale-90 opacity-45"
        )}
      >
        {mark.icon === "github" ? (
          <GithubMark />
        ) : (
          <ProductIcon active={isLit} name={mark.icon} />
        )}
      </span>
    </span>
  );
}

interface ChannelOrbitProps {
  address: string;
  lit: ReadonlySet<SwitchId>;
  org: { logo?: string | null; name: string };
}

/** The workspace and what reaches it. A drawing: the switches say the same. */
export function ChannelOrbit({ address, lit, org }: ChannelOrbitProps) {
  return (
    <div
      aria-hidden="true"
      className="bg-graphite text-cream relative h-36 shrink-0 overflow-hidden md:h-auto md:w-105 max-md:[@media(max-height:44rem)]:hidden"
    >
      <div
        className="absolute top-1/2 left-1/2 -translate-1/2 scale-75 md:top-[45%] md:scale-100"
        style={{ height: SIZE, width: SIZE }}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 size-full"
          fill="none"
          focusable="false"
          viewBox={`0 0 ${SIZE} ${SIZE}`}
        >
          {RINGS.map(({ opacity, radius }) => (
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              key={radius}
              r={radius}
              stroke="currentColor"
              strokeOpacity={opacity}
            />
          ))}
        </svg>
        {MARKS.map((mark) => (
          <Mark
            isLit={mark.switchId ? lit.has(mark.switchId) : false}
            key={mark.icon}
            mark={mark}
          />
        ))}
        <span className="bg-background text-foreground absolute top-1/2 left-1/2 flex h-10.5 max-w-44 -translate-1/2 items-center gap-2 rounded-lg ps-1.75 pe-3.5">
          <OrgAvatar org={org} size="sm" />
          <Text as="span" className="truncate" weight="semibold">
            {org.name}
          </Text>
        </span>
      </div>
      <span className="absolute bottom-8 left-8 opacity-55 max-md:hidden">
        <Text as="span" size="caption">
          {address}
        </Text>
      </span>
    </div>
  );
}
