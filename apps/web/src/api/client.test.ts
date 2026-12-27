// @vitest-environment jsdom
import { setupServer } from "msw/node";
import { afterAll, beforeAll, expect, test } from "vitest";
import { handlers } from "../mocks/handlers";
import { deleteAccount, getMe, login, logout } from "./client";

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

test("connexion, déconnexion et suppression", async () => {
  expect(await getMe()).toBeNull();
  await expect(login("a@b.ca", "mauvais")).rejects.toThrow("401");
  await login("a@b.ca", "secret");
  expect(await getMe()).toEqual({ email: "a@b.ca" });
  await logout();
  expect(await getMe()).toBeNull();
  await login("a@b.ca", "secret");
  await deleteAccount();
  expect(await getMe()).toBeNull();
});
