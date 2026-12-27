import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { en } from "../../text/en";
import { Composer } from "./Composer";

test("Enter sends the text and empties the field", async () => {
  const onSend = vi.fn();
  render(<Composer isThinking={false} onSend={onSend} />);
  const field = screen.getByRole("textbox", { name: en.chat.placeholder });

  await userEvent.type(field, "Une dérivée ?{Enter}");

  expect(onSend.mock.calls).toEqual([["Une dérivée ?"]]);
  expect(field).toHaveProperty("value", "");
});

test("Shift+Enter makes a new line and does not send", async () => {
  const onSend = vi.fn();
  render(<Composer isThinking={false} onSend={onSend} />);
  const field = screen.getByRole("textbox", { name: en.chat.placeholder });

  await userEvent.type(field, "a{Shift>}{Enter}{/Shift}b");

  expect(onSend).not.toHaveBeenCalled();
  expect(field).toHaveProperty("value", "a\nb");
});
