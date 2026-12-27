import App from "../../app/App";
import Login from "./Login";
import { useAuth } from "./useAuth";

export default function AuthGate() {
  const { data: user, isPending, isError, refetch, setUser } = useAuth();
  if (isPending) return <p className="empty">Chargement…</p>;
  if (isError)
    return (
      <p className="empty">
        Serveur injoignable. <button onClick={() => refetch()}>Réessayer</button>
      </p>
    );
  return user ? <App /> : <Login onDone={setUser} />;
}
