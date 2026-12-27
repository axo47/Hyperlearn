import { request } from "./client";
import type { components } from "./generated";

type Schemas = components["schemas"];

export type Account = Schemas["AccountResponse"];

/** Opened as a page, not requested: it leads to Google. */
export const GOOGLE_ADDRESS = "/api/v1/auth/google";

export const readOptions = () => request<Schemas["AuthOptions"]>("GET", "/auth/options");

export const register = (form: Schemas["RegisterRequest"]) =>
  request<Account>("POST", "/auth/register", form);

export const signIn = (form: Schemas["LoginRequest"]) =>
  request<Account>("POST", "/auth/login", form);

export const signOut = () => request<void>("POST", "/auth/logout");

export const readAccount = () => request<Account>("GET", "/me");

export const changePassword = (form: Schemas["ChangePasswordRequest"]) =>
  request<void>("PUT", "/me/password", form);

export const deleteAccount = (form: Schemas["DeleteAccountRequest"]) =>
  request<void>("POST", "/me/delete", form);
