import { afterEach, expect, test, vi } from "vitest";
import { ApiError, request } from "./client";

afterEach(() => vi.unstubAllGlobals());

test("an answer without a body is accepted", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 204 }));
  await expect(request("POST", "/auth/logout")).resolves.toBeUndefined();
});

test("an error that is not JSON still raises an ApiError", async () => {
  vi.stubGlobal("fetch", async () => new Response("<h1>Bad gateway</h1>", { status: 502 }));
  const error = await request("GET", "/me").catch((raised: unknown) => raised);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 502, code: "unknown" });
});

test("an error names the field that the API refuses", async () => {
  const detail = [{ type: "too_long", loc: ["body", "password"], msg: "At most 128 characters" }];
  vi.stubGlobal("fetch", async () => Response.json({ detail }, { status: 422 }));
  await expect(request("POST", "/auth/register", {})).rejects.toMatchObject({
    code: "invalid_password",
  });
});
