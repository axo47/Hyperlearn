import { readText } from "../text/useText";

const DELAY_MS = 700;
const WORD_MS = 35;
const failedOnce = new Set<string>();
const QUOTE_LENGTH = 80;

/** Simulated until the API has a tutor. */
export async function askTutor(question: string, onPartial?: (text: string) => void): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
  const words = readText().chat.demoAnswer(shorten(question)).split(" ");
  for (let count = 1; count <= words.length; count++) {
    onPartial?.(words.slice(0, count).join(" "));
    await new Promise((resolve) => setTimeout(resolve, WORD_MS));
    // Pour essayer « Réessayer » : une question avec « /erreur » est coupée la première fois.
    if (count === 3 && question.includes("/erreur") && !failedOnce.has(question)) {
      failedOnce.add(question);
      throw new Error("connection lost");
    }
  }
  return words.join(" ");
}

function shorten(question: string): string {
  // By character and not by `slice`, which can cut an emoji in two.
  const characters = [...question];
  if (characters.length <= QUOTE_LENGTH) return question;
  return `${characters.slice(0, QUOTE_LENGTH).join("").trimEnd()}…`;
}
