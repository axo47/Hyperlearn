import { useMutation } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { type Account, changePassword } from "../../api/auth";
import { codeOf } from "../../api/client";
import { ConfirmDialog } from "../../components/Dialog";
import { ErrorMessage } from "../../components/ErrorMessage";
import { LanguageSwitch } from "../../components/LanguageSwitch";
import { useText } from "../../text/useText";
import { useSetAccount } from "../auth/useAccount";
import "./SettingsPage.css";
import { useDeletion } from "./useDeletion";

export function SettingsPage({ account }: { account: Account }) {
  const text = useText();
  const { state } = useLocation();
  return (
    <main>
      <div className="SettingsPage-bar">
        <Link className="SettingsPage-back" to={state?.from ?? "/"}>
          <ArrowLeft size={18} />
          {text.settings.back}
        </Link>
      </div>
      <div className="SettingsPage-column">
        <h1>{text.settings.title}</h1>
        <section className="SettingsPage-part" aria-labelledby="settings-account">
          <h2 id="settings-account">{text.settings.account}</h2>
          <dl className="SettingsPage-details">
            <dt>{text.auth.name}</dt>
            <dd>{account.name}</dd>
            <dt>{text.auth.email}</dt>
            <dd>{account.email}</dd>
          </dl>
          {!account.has_password && <p className="hint">{text.settings.googleAccount}</p>}
        </section>
        <section className="SettingsPage-part" aria-labelledby="settings-language">
          <h2 id="settings-language">{text.language}</h2>
          <LanguageSwitch />
        </section>
        {account.has_password && <PasswordPart account={account} />}
        <DeletionPart account={account} />
      </div>
    </main>
  );
}

function PasswordPart({ account }: { account: Account }) {
  const text = useText();
  const setAccount = useSetAccount();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [isMissing, setMissing] = useState(false);
  const change = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      // The old session ends just before the new one arrives: a page that asked in between
      // believes that the student is signed out.
      setAccount(account);
      setCurrent("");
      setNext("");
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setMissing(current === "");
    if (current === "") change.reset();
    else change.mutate({ current_password: current, new_password: next });
  }

  return (
    <section className="SettingsPage-part" aria-labelledby="settings-password">
      <h2 id="settings-password">{text.settings.password}</h2>
      <form className="SettingsPage-form" onSubmit={submit} noValidate>
        {/* Tells password managers which account the new password belongs to. */}
        <input type="text" autoComplete="username" value={account.email} readOnly hidden />
        <label className="field">
          {text.settings.currentPassword}
          <input
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(event) => setCurrent(event.target.value)}
          />
        </label>
        <div className="field-with-hint">
          <label className="field">
            {text.settings.newPassword}
            <input
              type="password"
              autoComplete="new-password"
              aria-describedby="new-password-hint"
              value={next}
              onChange={(event) => setNext(event.target.value)}
            />
          </label>
          <p className="hint" id="new-password-hint">
            {text.auth.passwordHint}
          </p>
        </div>
        <p className="hint">{text.settings.passwordEffect}</p>
        <ErrorMessage code={isMissing ? "missing_password" : change.error && codeOf(change.error)} />
        {/* Always there, because screen readers only announce what changes inside it. */}
        <p className="SettingsPage-status" role="status">
          {change.isSuccess && text.settings.passwordChanged}
        </p>
        <button className="primary" disabled={change.isPending}>
          {text.settings.changePassword}
        </button>
      </form>
    </section>
  );
}

function DeletionPart({ account }: { account: Account }) {
  const text = useText();
  const [password, setPassword] = useState("");
  const [isMissing, setMissing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const deletion = useDeletion(account, () => setConfirming(false));
  const error = isMissing ? "missing_password" : deletion.error && codeOf(deletion.error);

  function submit(event: FormEvent) {
    event.preventDefault();
    const canConfirm = !account.has_password || password !== "";
    setMissing(!canConfirm);
    setConfirming(canConfirm);
  }

  return (
    <section className="SettingsPage-part" aria-labelledby="settings-deletion">
      <h2 id="settings-deletion">{text.settings.deletion}</h2>
      <p>{text.settings.deletionWarning}</p>
      <form className="SettingsPage-form" onSubmit={submit} noValidate>
        {account.has_password && (
          <label className="field">
            {text.auth.password}
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        )}
        <ErrorMessage code={error} />
        <button className="danger" disabled={deletion.isPending}>
          {text.settings.delete}
        </button>
      </form>
      {confirming && (
        <ConfirmDialog
          title={text.settings.deletionConfirm}
          warning={text.settings.deletionWarning}
          action={text.settings.delete}
          busy={deletion.isPending}
          onConfirm={() => deletion.mutate(account.has_password ? password : null)}
          onClose={() => setConfirming(false)}
        />
      )}
    </section>
  );
}
