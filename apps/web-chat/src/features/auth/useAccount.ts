import { type QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { type Account, readAccount } from "../../api/auth";
import { codeOf } from "../../api/client";

export type AccountState =
  | { status: "loading" }
  | { status: "unreachable"; retry: () => void }
  | { status: "signedOut" }
  | { status: "signedIn"; account: Account };

const ACCOUNT_KEY = ["account"];

/** Tells the other windows that the account may have changed: they then ask the API. */
const otherWindows =
  "BroadcastChannel" in globalThis ? new BroadcastChannel("easylearn:account") : null;

/** Who is signed in, asked to the API at startup and each time it may have changed. */
export function useAccount(): AccountState {
  useAskAgain();
  const { data, isPending, refetch } = useQuery({
    queryKey: ACCOUNT_KEY,
    queryFn: readAccountOrNull,
    staleTime: Infinity,
    // The session may have ended or changed meanwhile, in another tab or on another device.
    refetchOnWindowFocus: "always",
    retry: 1,
  });
  if (isPending) return { status: "loading" };
  if (data === undefined) return { status: "unreachable", retry: () => void refetch() };
  return data === null ? { status: "signedOut" } : { status: "signedIn", account: data };
}

/** `refetchOnWindowFocus` only notices a page that was hidden: of two windows side by side, neither is. */
function useAskAgain() {
  const client = useQueryClient();
  useEffect(() => {
    const ask = () => void client.refetchQueries({ queryKey: ACCOUNT_KEY });
    const handlePageShow = ({ persisted }: PageTransitionEvent) => {
      // The browser brings back an old page as it was, perhaps with the chats of another student:
      // forget who it was for, and show nothing until the answer.
      if (persisted) void client.resetQueries({ queryKey: ACCOUNT_KEY });
    };
    window.addEventListener("focus", ask);
    window.addEventListener("pageshow", handlePageShow);
    otherWindows?.addEventListener("message", ask);
    // Google sends the student back to a new page, so this one may follow a sign-in.
    otherWindows?.postMessage(null);
    return () => {
      window.removeEventListener("focus", ask);
      window.removeEventListener("pageshow", handlePageShow);
      otherWindows?.removeEventListener("message", ask);
    };
  }, [client]);
}

/** Call the result after signing in, or with `null` once signed out. It also tells the other windows. */
export function useSetAccount(): (account: Account | null) => void {
  const client = useQueryClient();
  return useCallback(
    (account) => {
      setAccount(client, account);
      otherWindows?.postMessage(null);
    },
    [client],
  );
}

/** For what the API answered. The other windows are not told, or they would answer each other forever. */
export function setAccount(client: QueryClient, account: Account | null): void {
  // An answer asked for before this change would undo it.
  void client.cancelQueries({ queryKey: ACCOUNT_KEY });
  client.setQueryData<Account | null>(ACCOUNT_KEY, account);
  if (account === null) {
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== ACCOUNT_KEY[0] });
  }
}

/** Being signed out is an answer, not a failure: it is neither retried nor shown as an error. */
export async function readAccountOrNull(): Promise<Account | null> {
  try {
    return await readAccount();
  } catch (error) {
    if (codeOf(error) === "not_signed_in") return null;
    throw error;
  }
}
