import { describe, expect, test } from "vitest";
import { bool, num, requireStr, str, strArr } from "../fields";

describe("fields that may be missing", () => {
  test("str returns string for string input", () => {
    expect(str("hello")).toBe("hello");
    expect(str("")).toBe("");
  });

  test("str returns undefined for non-string input", () => {
    expect(str(123)).toBeUndefined();
    expect(str(null)).toBeUndefined();
    expect(str(undefined)).toBeUndefined();
    expect(str(true)).toBeUndefined();
    expect(str({})).toBeUndefined();
  });

  test("num returns number for number input", () => {
    expect(num(42)).toBe(42);
    expect(num(0)).toBe(0);
    expect(num(-1)).toBe(-1);
  });

  test("num returns undefined for non-number input", () => {
    expect(num("42")).toBeUndefined();
    expect(num(null)).toBeUndefined();
    expect(num(undefined)).toBeUndefined();
  });

  test("bool returns boolean for boolean input", () => {
    expect(bool(true)).toBe(true);
    expect(bool(false)).toBe(false);
  });

  test("bool returns undefined for non-boolean input", () => {
    expect(bool("true")).toBeUndefined();
    expect(bool(1)).toBeUndefined();
    expect(bool(null)).toBeUndefined();
  });

  test("strArr returns string array for valid input", () => {
    expect(strArr(["a", "b"])).toEqual(["a", "b"]);
    expect(strArr([])).toEqual([]);
  });

  test("strArr returns undefined for non-array or mixed array", () => {
    expect(strArr("not-array")).toBeUndefined();
    expect(strArr([1, 2])).toBeUndefined();
    expect(strArr(["a", 2])).toBeUndefined();
    expect(strArr(null)).toBeUndefined();
  });
});

describe("fields that must be there", () => {
  test("returns string for valid non-empty string", () => {
    expect(requireStr("hello", "name")).toBe("hello");
  });

  test("throws for missing or empty", () => {
    expect(() => requireStr("", "name")).toThrow(
      "Missing required field: name"
    );
    expect(() => requireStr(null, "name")).toThrow(
      "Missing required field: name"
    );
    expect(() => requireStr(undefined, "name")).toThrow(
      "Missing required field: name"
    );
    expect(() => requireStr(42, "name")).toThrow(
      "Missing required field: name"
    );
  });
});
