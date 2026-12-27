import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useAccount } from "./useAccount";

afterEach(() => vi.unstubAllGlobals());

function open() {
  const client = new QueryClient();
  return renderHook(useAccount, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
}

// The second one matters for two windows side by side, which are both always visible.
test.each(["visibilitychange", "focus"])("a session that ended elsewhere is noticed on %s", async (event) => {
  const account = { name: "Ada", email: "ada@example.com", has_password: true };
  let answer = () => Response.json(account);
  vi.stubGlobal("fetch", async () => answer());
  const { result } = open();
  await waitFor(() => expect(result.current).toEqual({ status: "signedIn", account }));

  answer = () => Response.json({ detail: "not_signed_in" }, { status: 401 });
  act(() => void window.dispatchEvent(new Event(event)));

  await waitFor(() => expect(result.current).toEqual({ status: "signedOut" }));
});

test("a database that is down does not look like being signed out", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ detail: "database_unavailable" }, { status: 503 }),
  );
  const { result } = open();
  // It is asked a second time, after a second.
  await waitFor(() => expect(result.current.status).toBe("unreachable"), { timeout: 3000 });
});
