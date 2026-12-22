import { Table, TableBody, TableCell, TableRow } from "@ctrl-ui/react/ui/table";
import { Text } from "@ctrl-ui/react/ui/typography";
import {
  PLAN_LIMITS,
  PLAN_PRICES,
} from "@reflet/backend/convex/billing/plan_limits";
import { VersusHead } from "@/features/blog/components/comparison-table";
import { formatPrice } from "@/features/homepage/components/pricing/pricing-plans";

interface PlanPricing {
  enterprise?: string;
  free: string;
  paid: string;
}

interface PricingComparisonProps {
  competitorName: string;
  competitorPricing: PlanPricing;
}

const { free, pro } = PLAN_LIMITS;

/** Read from the limits the backend enforces, so no post quotes old prices. */
const REFLET_PRICING = {
  enterprise: "No such plan",
  free: `${free.maxMembers} members, ${free.maxFeedback} requests`,
  paid: `${formatPrice(PLAN_PRICES.pro.monthly)} a month or ${formatPrice(PLAN_PRICES.pro.yearly)} a year for the workspace: any number of members, ${pro.maxFeedback.toLocaleString("en-US")} requests`,
} as const satisfies PlanPricing;

/** What each product costs, plan by plan. */
export function PricingComparison({
  competitorName,
  competitorPricing,
}: PricingComparisonProps) {
  const rows = [
    { id: "free", name: "Free" },
    { id: "paid", name: "Paid" },
    { id: "enterprise", name: "Enterprise" },
  ] as const;
  return (
    <div className="-mx-3.5 my-8 overflow-x-auto tabular-nums">
      <Table>
        <VersusHead
          answerWidth="w-2/5"
          competitorName={competitorName}
          subject="Plan"
        />
        <TableBody>
          {rows
            .filter(({ id }) => competitorPricing[id])
            .map(({ id, name }) => (
              <TableRow key={id}>
                <TableCell className="align-top">
                  <Text size="label" weight="medium">
                    {name}
                  </Text>
                </TableCell>
                {[REFLET_PRICING[id], competitorPricing[id]].map((price) => (
                  <TableCell
                    className="align-top whitespace-normal"
                    key={price}
                  >
                    <div className="text-prose">
                      <Text className="text-pretty" size="label">
                        {price}
                      </Text>
                    </div>
                  </TableCell>
                ))}
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  );
}
