import { expect, test } from "vitest";
import { appFieldsOf } from "../app_fields";

test("keeps plain values in the order the app sent them", () => {
  expect(
    appFieldsOf({
      company: "Northwind",
      isTrial: false,
      plan: " Pro, yearly ",
      seats: 24,
    })
  ).toEqual([
    { key: "company", value: "Northwind" },
    { key: "isTrial", value: false },
    { key: "plan", value: "Pro, yearly" },
    { key: "seats", value: 24 },
  ]);
});

test("drops lists, objects, empty and oversized values", () => {
  expect(
    appFieldsOf({
      address: { city: "Lyon" },
      bio: "x".repeat(121),
      empty: " ",
      missing: null,
      roles: ["admin"],
      score: Number.NaN,
      ["k".repeat(41)]: "long key",
    })
  ).toEqual([]);
});

test.each([
  "password",
  "userPassword",
  "stripe_secret",
  "API-Key",
  "apiKey",
  "accessToken",
  "accesstoken",
  "sessionId",
  "cardNumber",
  "ssn",
  "authHeader",
  "Private Notes",
])("drops a field named %s", (key) => {
  expect(appFieldsOf({ [key]: "abc" })).toEqual([]);
});

test.each([
  "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig",
  "sk_live_abc",
  "ghp_abcdef",
  "xoxb-123",
  "Bearer abc",
  "-----BEGIN PRIVATE KEY-----",
])("drops a value that looks like a credential: %s", (value) => {
  expect(appFieldsOf({ note: value })).toEqual([]);
});

test("words that only contain a secret word stay", () => {
  expect(
    appFieldsOf({ author: "Ada", keyboard: "ISO", shipping: "Express" })
  ).toHaveLength(3);
});

test("stops at twelve fields and ignores anything that is not a record", () => {
  const many = Object.fromEntries(
    Array.from({ length: 30 }, (_, index) => [`field${index}`, index])
  );
  expect(appFieldsOf(many)).toHaveLength(12);
  for (const metadata of [undefined, null, "text", 3, ["a"]]) {
    expect(appFieldsOf(metadata)).toEqual([]);
  }
});
