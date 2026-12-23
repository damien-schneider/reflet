import type { GenericValidator, VObject } from "convex/values";
import { v } from "convex/values";
import type { TableNames } from "../_generated/dataModel";

/**
 * A whole row of a table, for a function that hands one out. A field added to
 * the table later goes out with it, so name the fields one by one in whatever
 * people outside the workspace can read.
 */
export const storedRow = <
  Table extends TableNames,
  Row,
  Fields extends Record<string, GenericValidator>,
>(
  table: Table,
  definition: { validator: VObject<Row, Fields> }
) =>
  definition.validator.extend({ _creationTime: v.number(), _id: v.id(table) });
