import { defineTable } from "convex/server";
import { v } from "convex/values";

export const uploadTables = {
  /** Files whose address was given out, so any text may show them. */
  publicFiles: defineTable({
    storageId: v.id("_storage"),
    url: v.string(),
  })
    .index("by_storage", ["storageId"])
    .index("by_url", ["url"]),
  /** One row: files stored up to this moment were looked at. */
  uploadSweeps: defineTable({ checkedUntil: v.number() }),
};
