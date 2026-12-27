import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router-dom";
import { expect, test, vi } from "vitest";
import type { Conversations } from "../features/chat/conversations";
import "../test/dialog";
import { Sidebar } from "./Sidebar";

const account = { name: "Ada", email: "ada@example.com", has_password: true };

function show(address: string) {
  const removeConversation = vi.fn();
  const conversations: Conversations = {
    subjects: [{ id: "maths", name: "Maths", color: "red" }],
    conversations: [
      { id: "1", title: "Équations", subjectId: "maths", messages: [] },
      { id: "2", title: "Révolution", subjectId: null, messages: [] },
    ],
    isSaved: true,
    addSubject: vi.fn(),
    renameSubject: vi.fn(),
    removeSubject: vi.fn(),
    addConversation: vi.fn(),
    renameConversation: vi.fn(),
    removeConversation,
    addMessage: vi.fn(),
  };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[address]}>
        <Sidebar account={account} conversations={conversations} onClose={vi.fn()} />
        <Address />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), removeConversation };
}

function Address() {
  return <output data-testid="address">{useLocation().pathname}</output>;
}

const address = () => screen.getByTestId("address").textContent;

test("the search ignores capitals and accents, and looks inside folded subjects", async () => {
  const { user } = show("/");
  await user.click(screen.getByRole("button", { name: "Maths" }));
  expect(screen.queryByRole("link", { name: "Équations" })).toBeNull();

  await user.type(screen.getByRole("searchbox"), "equa");

  expect(screen.getByRole("link", { name: "Équations" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: "Révolution" })).toBeNull();
});

test("removing the conversation being shown asks first, then leads to a new one", async () => {
  const { user, removeConversation } = show("/c/1");
  await user.click(screen.getByRole("button", { name: "Options for Équations" }));
  await user.click(screen.getByRole("menuitem", { name: "Delete" }));
  expect(removeConversation).not.toHaveBeenCalled();

  await user.click(screen.getByRole("button", { name: "Delete" }));

  expect(removeConversation).toHaveBeenCalledExactlyOnceWith("1");
  expect(address()).toBe("/");
});

test("Escape closes a menu and gives the focus back to its button", async () => {
  const { user } = show("/c/1");
  const button = screen.getByRole("button", { name: "Options for Révolution" });
  button.focus();

  await user.keyboard("{Enter}");
  expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Rename" }));

  await user.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(document.activeElement).toBe(button);
});
