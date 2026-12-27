import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { en } from "../../text/en";
import { AuthPage } from "./AuthPage";
import { useAccount } from "./useAccount";

/** The requests with a body: their address and what they hold. */
const sent: [string, unknown][] = [];

afterEach(() => {
  sent.length = 0;
  vi.unstubAllGlobals();
  localStorage.clear();
});

const refuse = (detail: string) => Response.json({ detail }, { status: 401 });
const wrong = () => refuse("wrong_credentials");

function openPage({ google, signIn = wrong }: { google: boolean; signIn?: () => Response }) {
  vi.stubGlobal("fetch", async (address: string, { body }: { body?: string }) => {
    if (body) sent.push([address, JSON.parse(body)]);
    if (address === "/api/v1/auth/options") return Response.json({ google });
    return address === "/api/v1/auth/login" ? signIn() : refuse("not_signed_in");
  });
  const client = new QueryClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/login"]}>
        <AuthPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

test("a wrong password shows its message", async () => {
  openPage({ google: false });
  await userEvent.type(screen.getByLabelText(en.auth.email), "ada@example.com");
  await userEvent.type(screen.getByLabelText(en.auth.password), "wrong");
  await userEvent.click(screen.getByRole("button", { name: en.auth.signIn }));

  const alert = await screen.findByRole("alert");
  expect(alert.textContent).toBe("Wrong email or password.");
});

test("a right password signs the student in", async () => {
  const account = { name: "Ada", email: "ada@example.com", has_password: true };
  const client = openPage({ google: false, signIn: () => Response.json(account) });
  await userEvent.type(screen.getByLabelText(en.auth.email), account.email);
  await userEvent.type(screen.getByLabelText(en.auth.password), "a long password{Enter}");

  const { result } = renderHook(useAccount, {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await waitFor(() => expect(result.current).toEqual({ status: "signedIn", account }));
});

test("signing up sends the name, the email and the password", async () => {
  openPage({ google: false });
  await userEvent.click(screen.getByRole("button", { name: en.auth.toSignUpAction }));
  await userEvent.type(screen.getByLabelText(en.auth.name), "Ada");
  await userEvent.type(screen.getByLabelText(en.auth.email), "ada@example.com");
  await userEvent.type(screen.getByLabelText(en.auth.password), "a long password{Enter}");

  await waitFor(() =>
    expect(sent).toContainEqual([
      "/api/v1/auth/register",
      { name: "Ada", email: "ada@example.com", password: "a long password" },
    ]),
  );
});

test("the Google button shows when Google is set up", async () => {
  openPage({ google: true });
  const button = await screen.findByRole("link", { name: en.auth.google });
  expect(button.getAttribute("href")).toBe("/api/v1/auth/google");
});

test("the Google button is hidden when Google is not set up", async () => {
  const client = openPage({ google: false });
  await waitFor(() => expect(client.isFetching()).toBe(0));
  expect(screen.queryByRole("link", { name: en.auth.google })).toBeNull();
});

test("choosing French changes the page, keeps what is typed, and is remembered", async () => {
  openPage({ google: false });
  await userEvent.type(screen.getByLabelText("Email"), "ada@example.com");

  await userEvent.click(screen.getByRole("button", { name: "Français" }));
  expect(screen.getByRole("button", { name: "Se connecter" })).toBeTruthy();
  expect(screen.getByLabelText("Courriel")).toHaveProperty("value", "ada@example.com");

  expect(localStorage.getItem("easylearn:language")).toBe("fr");
  cleanup();
  openPage({ google: false });
  expect(screen.getByRole("button", { name: "Se connecter" })).toBeTruthy();
});
