import { useState } from "react";
import { deleteAccount, logout } from "../../api/client";
import { useAuth } from "./useAuth";

export default function AccountMenu() {
  const { data: user, setUser } = useAuth();
  const [busy, setBusy] = useState(false);

  async function leave(action: () => Promise<void>, erase = false) {
    setBusy(true);
    try {
      await action();
      if (erase) localStorage.removeItem("tuteur-v2");
      setUser(null);
    } catch {
      alert("Ça n’a pas fonctionné. Réessaie.");
      setBusy(false);
    }
  }

  return (
    <div>
      <p><small>{user?.email}</small></p>
      <button className="add" disabled={busy} onClick={() => leave(logout)}>
        Se déconnecter
      </button>
      <button className="add" disabled={busy} onClick={() =>
        confirm("Supprimer ton compte et toutes tes données ? C’est définitif.") &&
        leave(deleteAccount, true)}>
        Supprimer mon compte
      </button>
    </div>
  );
}
