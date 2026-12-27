import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, renderHook, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { deleteAccount, readAccount, readOptions } from "../api/auth";
import { ApiError } from "../api/client";
import { useConversations } from "../features/chat/useConversations";
import "../test/dialog";
import { en } from "../text/en";
import { App } from "./App";
import { createQueryClient } from "./queryClient";

vi.mock("../api/auth");

const alice = { name: "Alice", email: "alice@example.com", has_password: false };
const bob = { name: "Bob", email: "bob@example.com", has_password: false };

beforeEach(() => {
  vi.mocked(readOptions).mockResolvedValue({ google: true });
  // jsdom does not have it. Here, a computer.
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
  localStorage.clear();
});

/** Alice, who has one chat, opens her settings. */
async function openSettings() {
  vi.mocked(readAccount).mockResolvedValue(alice);
  const { result } = renderHook(() => useConversations(alice.email));
  act(() => void result.current.addConversation("Bonjour", null));
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={["/settings"]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByRole("heading", { name: en.settings.title });
  return { chatsOfAlice: () => result.current.conversations };
}

async function confirmDeletion() {
  await userEvent.click(screen.getByRole("button", { name: en.settings.delete }));
  const dialog = within(screen.getByRole("dialog"));
  await userEvent.click(dialog.getByRole("button", { name: en.settings.delete }));
}

test("a page that still shows Alice does not delete the account of Bob, who signed in since", async () => {
  const { chatsOfAlice } = await openSettings();
  vi.mocked(readAccount).mockResolvedValue(bob);

  await confirmDeletion();

  expect(await screen.findByText(bob.email)).toBeTruthy();
  expect(screen.queryByText(alice.email)).toBeNull();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(deleteAccount).not.toHaveBeenCalled();
  expect(chatsOfAlice()).toHaveLength(1);
});

test("a deletion that worked, but whose answer was lost, is finished", async () => {
  const { chatsOfAlice } = await openSettings();
  vi.mocked(deleteAccount).mockImplementation(async () => {
    vi.mocked(readAccount).mockRejectedValue(new ApiError(401, "not_signed_in"));
    throw new ApiError(0, "unreachable");
  });

  await confirmDeletion();

  expect(await screen.findByRole("button", { name: en.auth.signIn })).toBeTruthy();
  expect(chatsOfAlice()).toEqual([]);
});
