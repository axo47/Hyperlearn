import { FormEvent, useState } from "react";
import { login, register, User } from "../../api/client";

export default function Login({ onDone }: { onDone: (user: User) => void }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const get = (k: string) => String(d.get(k) ?? "");
    if (signup && get("password") !== get("confirm"))
      return setError("Les deux mots de passe sont différents.");
    setBusy(true);
    try {
      onDone(signup
        ? await register(get("name"), get("email"), get("password"))
        : await login(get("email"), get("password")));
    } catch {
      setError(
        signup
          ? "Inscription refusée. Essaie un autre courriel."
          : "Courriel ou mot de passe refusé.",
      );
      setBusy(false);
    }
  }

  const tab = (value: boolean, label: string) => (
    <button
      type="button"
      className={signup === value ? "on" : ""}
      onClick={() => {
        setSignup(value);
        setError("");
      }}
    >
      {label}
    </button>
  );

  return (
    <div className="auth">
      <section className="hero">
        <h1>Hyperlearn</h1>
        <p>Tes cours, tes exercices et ton tuteur au même endroit.</p>
      </section>
      <form onSubmit={submit}>
        <div className="seg">
          {tab(false, "Connexion")}
          {tab(true, "Inscription")}
        </div>
        {signup && (
          <label>
            Nom
            <input name="name" autoComplete="name" required />
          </label>
        )}
        <label>
          Courriel
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Mot de passe
          <input
            name="password"
            type="password"
            required
            minLength={signup ? 8 : 1}
            autoComplete={signup ? "new-password" : "current-password"}
          />
        </label>
        {signup && (
          <label>
            Confirme le mot de passe
            <input
              name="confirm"
              type="password"
              autoComplete="new-password"
              required
            />
          </label>
        )}
        <p role="alert">{error}</p>
        <button className="primary" disabled={busy}>
          {signup ? "Créer mon compte" : "Se connecter"}
        </button>
      </form>
    </div>
  );
}
