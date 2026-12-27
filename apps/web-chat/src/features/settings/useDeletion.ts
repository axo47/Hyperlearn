import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { type Account, deleteAccount } from "../../api/auth";
import { isAnswerLost } from "../../api/client";
import { readAccountOrNull, setAccount, useSetAccount } from "../auth/useAccount";
import { forgetConversations } from "../chat/useConversations";

/** Deletes the account that the page shows, and nobody else's. It finishes even if the student leaves the page. */
export function useDeletion(shown: Account, onError: () => void) {
  const client = useQueryClient();
  const changeAccount = useSetAccount();
  /** An earlier try may have worked without its answer arriving. */
  const mayBeDone = useRef(false);

  function finish() {
    forgetConversations(shown.email);
    changeAccount(null);
  }

  return useMutation({
    mutationFn: async (password: string | null) => {
      const current = await readAccountOrNull();
      if (current === null && mayBeDone.current) return finish();
      // Another window changed the account since: this would delete the wrong one.
      if (current?.email !== shown.email) return setAccount(client, current);
      try {
        await deleteAccount({ password });
      } catch (error) {
        mayBeDone.current = isAnswerLost(error);
        // Signed in a moment ago and no longer: almost surely deleted, with only the answer missing.
        if (!mayBeDone.current || (await readAccountOrNull()) !== null) throw error;
      }
      finish();
    },
    onError,
  });
}
