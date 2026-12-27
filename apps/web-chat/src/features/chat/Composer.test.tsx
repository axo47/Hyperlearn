import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { en } from "../../text/en";
import type { Language } from "../../text/useText";
import { Composer } from "./Composer";

afterEach(() => vi.unstubAllGlobals());

function renderBox() {
  const onSend = vi.fn();
  function Box() {
    const ref = useRef<HTMLTextAreaElement>(null);
    const dictationLanguage = useState<Language | null>(null);
    const page = { ref, focusField: () => ref.current?.focus(), dictationLanguage };
    return <Composer isThinking={false} onSend={onSend} {...page} />;
  }
  const { unmount } = render(<Box />);
  return { onSend, unmount, field: screen.getByRole("textbox", { name: en.chat.placeholder }) };
}

test("Enter sends the text and empties the field", async () => {
  const { field, onSend } = renderBox();

  await userEvent.type(field, "Une dérivée ?{Enter}");

  expect(onSend.mock.calls).toEqual([["Une dérivée ?"]]);
  expect(field).toHaveProperty("value", "");
});

test("Shift+Enter makes a new line and does not send", async () => {
  const { field, onSend } = renderBox();

  await userEvent.type(field, "a{Shift>}{Enter}{/Shift}b");

  expect(onSend).not.toHaveBeenCalled();
  expect(field).toHaveProperty("value", "a\nb");
});

/** In place of the browser's speech recognition: the test decides when it starts, hears and ends. */
class FakeRecognition {
  static last: FakeRecognition;
  lang = "";
  onstart?: () => void;
  onresult?: (event: { results: { transcript: string }[][] }) => void;
  onerror?: (event: { error: string }) => void;
  onend?: () => void;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn();

  constructor() {
    FakeRecognition.last = this;
  }

  hear(...results: string[]) {
    act(() => this.onresult?.({ results: results.map((transcript) => [{ transcript }]) }));
  }
}

const clickButton = (name: string) => userEvent.click(screen.getByRole("button", { name }));

/** Types `typed`, then starts to dictate. */
async function dictateAfter(typed: string) {
  vi.stubGlobal("SpeechRecognition", FakeRecognition);
  const box = renderBox();
  await userEvent.type(box.field, typed);
  await clickButton(en.dictation.start);
  const recognition = FakeRecognition.last;
  act(() => recognition.onstart?.());
  return { ...box, recognition };
}

test("spoken words follow the typed ones, up to the last, and are not sent", async () => {
  const { field, onSend, recognition } = await dictateAfter("Hello,");
  recognition.hear("what is");

  await clickButton(en.dictation.stop);
  recognition.hear("what is a derivative", " and why");
  act(() => recognition.onend?.());
  expect(document.activeElement).toBe(field);

  expect(recognition.stop).toHaveBeenCalled();
  expect(field).toHaveProperty("value", "Hello, what is a derivative and why");
  expect(onSend).not.toHaveBeenCalled();
});

test("Enter ends the dictation first, then sends the complete text", async () => {
  const { onSend, recognition } = await dictateAfter("Hello");
  recognition.hear("you");

  await userEvent.keyboard("{Enter}");
  recognition.hear("you too");
  expect(recognition.stop).toHaveBeenCalled();
  expect(onSend).not.toHaveBeenCalled();
  act(() => recognition.onend?.());

  await userEvent.keyboard("{Enter}");
  expect(onSend.mock.calls).toEqual([["Hello you too"]]);
});

test("Send, while dictating, ends the dictation and leaves Enter ready to send", async () => {
  const { onSend, recognition } = await dictateAfter("Hello");
  recognition.hear("you");

  await clickButton(en.chat.send);
  expect(recognition.stop).toHaveBeenCalled();
  expect(onSend).not.toHaveBeenCalled();
  act(() => recognition.onend?.());

  await userEvent.keyboard("{Enter}");
  expect(onSend.mock.calls).toEqual([["Hello you"]]);
});

test("typing ends the dictation, whose next words do not replace what was typed", async () => {
  const { field, recognition } = await dictateAfter("Hello");
  recognition.hear("you");

  await userEvent.type(field, "!");
  recognition.hear("you too");

  expect(recognition.abort).toHaveBeenCalled();
  expect(field).toHaveProperty("value", "Hello you!");
});

test("the microphone is released when the box goes away", async () => {
  const { unmount, recognition } = await dictateAfter("Hello");

  unmount();

  expect(recognition.abort).toHaveBeenCalled();
});

test("the microphone stops when the student goes to another window", async () => {
  const { recognition } = await dictateAfter("Hello");

  act(() => void window.dispatchEvent(new Event("blur")));

  expect(recognition.stop).toHaveBeenCalled();
});

test("a refused microphone is explained, until the question is sent", async () => {
  const { recognition } = await dictateAfter("Hello");

  act(() => recognition.onerror?.({ error: "not-allowed" }));

  expect(screen.getByRole("alert").textContent).toBe(en.errors["not-allowed"]);
  await userEvent.keyboard("{Enter}");
  expect(screen.queryByRole("alert")).toBeNull();
});

test("another language can be chosen while listening, without losing the last words", async () => {
  const { field, recognition } = await dictateAfter("Hello,");

  await clickButton(en.dictation.speak("French"));
  recognition.hear("the word");
  act(() => recognition.onend?.());
  FakeRecognition.last.hear("dérivée");

  expect([recognition.lang, FakeRecognition.last.lang]).toEqual(["en-US", "fr-FR"]);
  expect(FakeRecognition.last.start).toHaveBeenCalled();
  expect(field).toHaveProperty("value", "Hello, the word dérivée");
});

test("there is no microphone button without speech recognition", () => {
  renderBox();

  expect(screen.queryByRole("button", { name: en.dictation.start })).toBeNull();
});
