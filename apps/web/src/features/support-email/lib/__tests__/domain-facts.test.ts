import { describe, expect, it } from "vitest";
import {
  domainStatus,
  recordStatus,
  recordsProgress,
} from "@/features/support-email/lib/domain-facts";
import type { SendingDomainRecord } from "@/features/support-email/lib/support-email-types";

const record = (
  name: string,
  status: string,
  type = "TXT"
): SendingDomainRecord => ({
  name,
  record: "SPF",
  status,
  type,
  value: "v=spf1",
});

describe("recordStatus", () => {
  it("says what the check found", () => {
    expect(recordStatus({ status: "verified" }).text).toBe("Found");
    expect(recordStatus({ status: "failed" }).tone).toBe("problem");
  });

  it("treats a status it does not know as not found yet", () => {
    expect(recordStatus({ status: "not_started" }).text).toBe("Not found yet");
    expect(recordStatus({ status: "brand_new" }).tone).toBe("waiting");
  });
});

describe("recordsProgress", () => {
  it("names the record that is still missing", () => {
    expect(
      recordsProgress([
        record("send.support", "verified", "MX"),
        record("send.support", "verified"),
        record("resend._domainkey.support", "pending"),
      ])
    ).toBe(
      "2 of 3 records found. Still missing: TXT resend._domainkey.support."
    );
  });

  it("names every missing record", () => {
    expect(
      recordsProgress([
        record("a", "verified"),
        record("b", "pending"),
        record("c", "failed", "MX"),
      ])
    ).toBe("1 of 3 records found. Still missing: TXT b, MX c.");
  });

  it("does not list them all when none is there", () => {
    expect(
      recordsProgress([record("a", "pending"), record("b", "pending")])
    ).toBe("None of the records are there yet.");
  });
});

describe("domainStatus", () => {
  it("is done once the domain is verified", () => {
    expect(domainStatus({ records: [], status: "verified" })).toEqual({
      text: "Your domain is verified.",
      tone: "done",
    });
  });

  it("waits for the records of a new domain", () => {
    expect(domainStatus({ records: [], status: "not_started" }).tone).toBe(
      "waiting"
    );
  });

  it("says what failed, and which record to look at", () => {
    expect(
      domainStatus({
        records: [record("a", "verified"), record("b", "failed")],
        status: "partially_failed",
      })
    ).toEqual({
      text: "Some records do not match. 1 of 2 records found. Still missing: TXT b.",
      tone: "problem",
    });
  });
});
