import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, renderHook, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { changePassword, deleteAccount, readAccount } from "../../api/auth";
import { ApiError } from "../../api/client";
import "../../test/dialog";
import { en } from "../../text/en";
import { useConversations } from "../chat/useConversations";
import { SettingsPage } from "./SettingsPage";

vi.mock("../../api/auth");

afterEach(() => vi.resetAllMocks());

function show(hasPassword: boolean) {
  const account = { name: "Ada", email: "ada@example.com", has_password: hasPassword };
  vi.mocked(readAccount).mockResolvedValue(account);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <SettingsPage account={account} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

async function confirmDeletion() {
  const dialog = within(screen.getByRole("dialog"));
  await userEvent.click(dialog.getByRole("button", { name: en.settings.delete }));
}

test("an account without a password is deleted without one, after a confirmation", async () => {
  vi.mocked(deleteAccount).mockResolvedValue();
  show(false);
  expect(document.querySelector('input[type="password"]')).toBeNull();

  await userEvent.click(screen.getByRole("button", { name: en.settings.delete }));
  expect(deleteAccount).not.toHaveBeenCalled();

  await confirmDeletion();
  await waitFor(() =>
    expect(deleteAccount).toHaveBeenCalledExactlyOnceWith({ password: null }),
  );
});

test("an account with a password is deleted with it, and its chats are forgotten", async () => {
  vi.mocked(deleteAccount).mockResolvedValue();
  const { result } = renderHook(() => useConversations("ada@example.com"));
  act(() => void result.current.addConversation("Bonjour", null));
  show(true);

  await userEvent.type(screen.getByLabelText(en.auth.password, { selector: "input" }), "a long password");
  await userEvent.click(screen.getByRole("button", { name: en.settings.delete }));
  await confirmDeletion();

  await waitFor(() => expect(result.current.conversations).toEqual([]));
  expect(deleteAccount).toHaveBeenCalledExactlyOnceWith({ password: "a long password" });
});

test("a deletion refused for a wrong password keeps the chats", async () => {
  vi.mocked(deleteAccount).mockRejectedValue(new ApiError(403, "wrong_password"));
  const { result } = renderHook(() => useConversations("ada@example.com"));
  act(() => void result.current.addConversation("Bonjour", null));
  show(true);

  await userEvent.type(screen.getByLabelText(en.auth.password, { selector: "input" }), "not my password");
  await userEvent.click(screen.getByRole("button", { name: en.settings.delete }));
  await confirmDeletion();

  expect((await screen.findByRole("alert")).textContent).toBe("Wrong password.");
  expect(result.current.conversations).toHaveLength(1);
});

test("a wrong current password is explained", async () => {
  vi.mocked(changePassword).mockRejectedValue(new ApiError(403, "wrong_password"));
  show(true);

  await userEvent.type(screen.getByLabelText(en.settings.currentPassword), "not my password");
  await userEvent.type(screen.getByLabelText(en.settings.newPassword), "a new long password");
  await userEvent.click(screen.getByRole("button", { name: en.settings.changePassword }));

  expect((await screen.findByRole("alert")).textContent).toBe("Wrong password.");
  expect(vi.mocked(changePassword).mock.calls[0]?.[0]).toEqual({
    current_password: "not my password",
    new_password: "a new long password",
  });
});
