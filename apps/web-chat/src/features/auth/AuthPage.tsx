import { useMutation, useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { GOOGLE_ADDRESS, readOptions, register, signIn } from "../../api/auth";
import { codeOf } from "../../api/client";
import { NAME_MAX_LENGTH } from "../../api/generated";
import { ErrorMessage } from "../../components/ErrorMessage";
import { LanguageSwitch } from "../../components/LanguageSwitch";
import { useText } from "../../text/useText";
import "./AuthPage.css";
import { useSetAccount } from "./useAccount";

type Mode = "signIn" | "signUp";

export function AuthPage() {
  const text = useText();
  const { mode, error, isSending, submit, switchMode } = useAuthForm();
  const hasGoogle = useHasGoogle();
  const isSignUp = mode === "signUp";

  return (
    <main className="AuthPage">
      <header className="AuthPage-header">
        <h1>
          <span className="AuthPage-name">{text.appName}</span>
        </h1>
        <p>{text.auth.welcome}</p>
      </header>

      {hasGoogle && (
        <>
          <a className="AuthPage-google" href={GOOGLE_ADDRESS}>
            <GoogleLogo />
            {text.auth.google}
          </a>
          <p className="AuthPage-or">{text.auth.or}</p>
        </>
      )}

      <form className="AuthPage-form" onSubmit={submit} noValidate>
        {isSignUp && (
          <label className="field">
            {text.auth.name}
            <input name="name" autoComplete="name" maxLength={NAME_MAX_LENGTH} />
          </label>
        )}
        <label className="field">
          {text.auth.email}
          <input name="email" type="email" autoComplete="email" />
        </label>
        <div className="field-with-hint">
          <label className="field">
            {text.auth.password}
            <input
              name="password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              aria-describedby={isSignUp ? "password-hint" : undefined}
            />
          </label>
          {isSignUp && (
            <p className="hint" id="password-hint">
              {text.auth.passwordHint}
            </p>
          )}
        </div>
        <ErrorMessage code={error} />
        <button className="primary" disabled={isSending}>
          {isSignUp ? text.auth.signUp : text.auth.signIn}
        </button>
      </form>

      <p className="AuthPage-switch">
        {isSignUp ? text.auth.toSignIn : text.auth.toSignUp}{" "}
        <button type="button" onClick={switchMode} disabled={isSending}>
          {isSignUp ? text.auth.toSignInAction : text.auth.toSignUpAction}
        </button>
      </p>
      <LanguageSwitch />
    </main>
  );
}

function useAuthForm() {
  const [mode, setMode] = useState<Mode>("signIn");
  const [parameters, setParameters] = useSearchParams();
  const [isMissing, setMissing] = useState(false);
  const setAccount = useSetAccount();
  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: (form: FormData) => send(mode, form),
    onSuccess: setAccount,
  });

  function forgetAddressError() {
    if (parameters.has("error")) setParameters({}, { replace: true });
  }

  return {
    mode,
    /** A code for `ErrorMessage`. The address holds one when Google sent the student back. */
    error: isMissing ? "missing_password" : error ? codeOf(error) : parameters.get("error"),
    isSending: isPending,
    submit(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      forgetAddressError();
      const form = new FormData(event.currentTarget);
      // At sign-up, the API answers with the length that it wants.
      const cannotSend = mode === "signIn" && form.get("password") === "";
      setMissing(cannotSend);
      if (cannotSend) reset();
      else mutate(form);
    },
    switchMode() {
      forgetAddressError();
      setMissing(false);
      reset();
      setMode(mode === "signIn" ? "signUp" : "signIn");
    },
  };
}

function useHasGoogle(): boolean {
  const { data } = useQuery({
    queryKey: ["authOptions"],
    queryFn: readOptions,
    staleTime: Infinity,
    retry: false,
  });
  return data?.google ?? false;
}

function send(mode: Mode, form: FormData) {
  const read = (field: string) => String(form.get(field) ?? "");
  const credentials = { email: read("email"), password: read("password") };
  return mode === "signIn" ? signIn(credentials) : register({ name: read("name"), ...credentials });
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path
        fill="#ea4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285f4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#fbbc05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34a853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
