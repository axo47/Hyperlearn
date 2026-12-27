import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMe, User } from "../../api/client";

export function useAuth() {
  const client = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: getMe, retry: false });
  const setUser = (user: User | null) => {
    // Ne rien garder en mémoire d’un compte à l’autre.
    if (!user) client.removeQueries({ predicate: (q) => q.queryKey[0] !== "me" });
    client.setQueryData(["me"], user);
  };
  return { ...me, setUser };
}
