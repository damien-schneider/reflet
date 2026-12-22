import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export const DAY = 24 * 60 * 60 * 1000;
export const HOUR = 60 * 60 * 1000;

/** What every part of the demo workspace is written against. */
export interface DemoContext {
  customers: Map<string, Id<"externalUsers">>;
  now: number;
  organizationId: Id<"organizations">;
  ownerId: string;
}

interface DemoCustomer {
  company?: string;
  email?: string;
  joinedDaysAgo: number;
  key: string;
  metadata?: Record<string, boolean | number | string>;
  name?: string;
  seenHoursAgo: number;
  verified: boolean;
}

const NAMED_CUSTOMERS: DemoCustomer[] = [
  {
    company: "Northwind",
    email: "sofia@northwind.example",
    joinedDaysAgo: 210,
    key: "sofia",
    metadata: { plan: "Team", role: "Operations lead", seats: 24 },
    name: "Sofia Klein",
    seenHoursAgo: 2,
    verified: true,
  },
  {
    company: "Halcyon",
    email: "ada@halcyon.example",
    joinedDaysAgo: 168,
    key: "ada",
    metadata: { plan: "Business", role: "Support manager", seats: 61 },
    name: "Ada Okafor",
    seenHoursAgo: 4,
    verified: true,
  },
  {
    company: "Lumen",
    email: "tomas@lumen.example",
    joinedDaysAgo: 95,
    key: "tomas",
    metadata: { plan: "Team", role: "Head of facilities", seats: 12 },
    name: "Tomás Ortiz",
    seenHoursAgo: 26,
    verified: true,
  },
  {
    company: "Brightside",
    email: "priya@brightside.example",
    joinedDaysAgo: 41,
    key: "priya",
    metadata: { plan: "Starter", seats: 5 },
    name: "Priya Raman",
    seenHoursAgo: 50,
    verified: true,
  },
  {
    company: "Fjord",
    email: "jonas@fjord.example",
    joinedDaysAgo: 300,
    key: "jonas",
    metadata: { plan: "Business", role: "Security officer", seats: 140 },
    name: "Jonas Berg",
    seenHoursAgo: 71,
    verified: true,
  },
  {
    joinedDaysAgo: 12,
    key: "camille",
    name: "Camille",
    seenHoursAgo: 90,
    verified: false,
  },
];

const VOTER_COUNT = 54;

const voter = (index: number): DemoCustomer => ({
  email: `person${index + 1}@customers.example`,
  joinedDaysAgo: 20 + index * 3,
  key: `voter-${index}`,
  name: `Customer ${index + 1}`,
  seenHoursAgo: 5 + index * 7,
  verified: true,
});

export const seedCustomers = async (
  ctx: MutationCtx,
  { now, organizationId }: Omit<DemoContext, "customers">
): Promise<DemoContext["customers"]> => {
  const customers: DemoContext["customers"] = new Map();
  const everyone = [
    ...NAMED_CUSTOMERS,
    ...Array.from({ length: VOTER_COUNT }, (_, index) => voter(index)),
  ];
  for (const person of everyone) {
    const id = await ctx.db.insert("externalUsers", {
      createdAt: now - person.joinedDaysAgo * DAY,
      email: person.email,
      externalId: `demo-${person.key}`,
      lastSeenAt: now - person.seenHoursAgo * HOUR,
      metadata: person.company
        ? { company: person.company, ...person.metadata }
        : person.metadata,
      name: person.name,
      organizationId,
      verified: person.verified,
    });
    customers.set(person.key, id);
  }
  return customers;
};

export const customerId = (
  customers: DemoContext["customers"],
  key: string
): Id<"externalUsers"> => {
  const id = customers.get(key);
  if (!id) {
    throw new Error(`Unknown demo customer: ${key}`);
  }
  return id;
};
