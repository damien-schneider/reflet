import type {
  GenericTableInfo,
  OrderedQuery,
  Query,
  QueryInitializer,
} from "convex/server";
import type { Infer } from "convex/values";
import { v } from "convex/values";

/** `count` is exact unless `isCapped`; then there are at least that many. */
export const cappedCountValidator = v.object({
  count: v.number(),
  isCapped: v.boolean(),
});

export type CappedCount = Infer<typeof cappedCountValidator>;

/** Counts rows while reading at most `cap` + 1 of them. */
export const countUpTo = async <TableInfo extends GenericTableInfo>(
  rows:
    | OrderedQuery<TableInfo>
    | Query<TableInfo>
    | QueryInitializer<TableInfo>,
  cap: number
): Promise<CappedCount> => {
  const { length } = await rows.take(cap + 1);
  return { count: Math.min(length, cap), isCapped: length > cap };
};
