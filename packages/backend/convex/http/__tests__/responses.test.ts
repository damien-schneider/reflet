import { describe, expect, test } from "vitest";
import { errorResponse, jsonResponse } from "../responses";

describe("API responses", () => {
  test("jsonResponse returns JSON with correct headers", () => {
    const response = jsonResponse({ foo: "bar" });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/json");
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("*");
  });

  test("jsonResponse supports custom status", () => {
    const response = jsonResponse({ ok: true }, 201);
    expect(response.status).toBe(201);
  });

  test("errorResponse returns error JSON with 400 default", () => {
    const response = errorResponse("Bad input");
    expect(response.status).toBe(400);
  });

  test("errorResponse supports custom status code", () => {
    const response = errorResponse("Not found", 404);
    expect(response.status).toBe(404);
  });
});
