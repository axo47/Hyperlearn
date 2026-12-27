import { MutationCache, QueryClient } from "@tanstack/react-query";
import { codeOf } from "../api/client";
import { setAccount } from "../features/auth/useAccount";

export function createQueryClient(): QueryClient {
  const client = new QueryClient({
    mutationCache: new MutationCache({
      onError: (error) => {
        // The session ended elsewhere: the sign-in screen replaces the page, whatever it was.
        if (codeOf(error) === "not_signed_in") setAccount(client, null);
      },
    }),
    defaultOptions: {
      // Without a network, fail at once instead of waiting for it, without a word.
      queries: { networkMode: "always" },
      // `gcTime`: some forms hold a password, which must not stay in memory once the page is left.
      mutations: { networkMode: "always", gcTime: 0 },
    },
  });
  return client;
}
