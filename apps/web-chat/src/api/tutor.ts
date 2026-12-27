import { readText } from "../text/useText";

const DELAY_MS = 700;
const QUOTE_LENGTH = 80;

/** Simulated until the API has a tutor. */
export async function askTutor(question: string): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
  return readText().chat.demoAnswer(shorten(question));
}

function shorten(question: string): string {
  // By character and not by `slice`, which can cut an emoji in two.
  const characters = [...question];
  if (characters.length <= QUOTE_LENGTH) return question;
  return `${characters.slice(0, QUOTE_LENGTH).join("").trimEnd()}…`;
}
