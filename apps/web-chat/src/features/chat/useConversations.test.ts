import { act, renderHook } from "@testing-library/react";
import { beforeEach, expect, test } from "vitest";
import { forgetConversations, useConversations } from "./useConversations";

beforeEach(() => localStorage.clear());

function open(email: string) {
  return renderHook(() => useConversations(email));
}

function storageKey(): string {
  const key = localStorage.key(0);
  if (key === null) throw new Error("Nothing is stored");
  return key;
}

test("two accounts do not share conversations", () => {
  const ada = open("ada@example.com");
  act(() => {
    const { id } = ada.result.current.addConversation("C’est quoi une dérivée ?", null);
    ada.result.current.addMessage(id, { id: "1", author: "student", text: "Bonjour" });
  });
  ada.unmount();

  const alan = open("alan@example.com");
  expect(alan.result.current).toMatchObject({ subjects: [], conversations: [] });
  expect(open("ada@example.com").result.current.conversations).toMatchObject([
    { title: "C’est quoi une dérivée ?", messages: [{ text: "Bonjour" }] },
  ]);
});

test("damaged data starts empty", () => {
  const before = open("ada@example.com");
  act(() => before.result.current.addSubject("Maths"));
  before.unmount();
  localStorage.setItem(storageKey(), "{");

  const after = open("ada@example.com");
  expect(after.result.current).toMatchObject({ subjects: [], conversations: [] });
});

test("one unreadable chat or subject does not take the others with it", () => {
  const before = open("ada@example.com");
  act(() => before.result.current.addSubject("Maths"));
  before.unmount();
  const maths = before.result.current.subjects[0];
  const chat = { id: "1", title: "Good", subjectId: maths?.id, messages: [] };
  const damaged = {
    subjects: [maths, { id: "no name" }],
    conversations: [
      chat,
      { ...chat, id: "2", title: "Bad", messages: [{ author: "nobody" }] },
      { ...chat, id: "3", title: "Orphan", subjectId: "gone" },
    ],
  };
  localStorage.setItem(storageKey(), JSON.stringify(damaged));

  const after = open("ada@example.com");
  expect(after.result.current).toMatchObject({
    subjects: [maths],
    conversations: [chat, { title: "Orphan", subjectId: null }],
  });
});

test("writing keeps what another tab just added", () => {
  const { result } = open("ada@example.com");
  act(() => result.current.addSubject("Maths"));
  const key = storageKey();
  const kept = JSON.parse(localStorage.getItem(key) ?? "");
  kept.subjects.push({ id: "other-tab", name: "Chimie", color: "#2a8a68" });
  localStorage.setItem(key, JSON.stringify(kept));

  act(() => result.current.addSubject("Physique"));

  expect(result.current.subjects.map(({ name }) => name)).toEqual(["Maths", "Chimie", "Physique"]);
});

test("an answer does not bring back forgotten conversations", () => {
  const { result } = open("ada@example.com");
  let id = "";
  act(() => {
    id = result.current.addConversation("Bonjour", null).id;
  });

  act(() => forgetConversations("ada@example.com"));
  act(() => result.current.addMessage(id, { id: "1", author: "tutor", text: "Trop tard" }));

  expect(result.current.conversations).toEqual([]);
  expect(localStorage).toHaveLength(0);
});
