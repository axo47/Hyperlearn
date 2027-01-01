import type { Text } from "../../text/en";

/** Temporary shape, to confirm with Goat and Hassib (`practice.py`). */
export type Question = {
  id: string;
  level: "easy" | "medium";
  prompt: string;
  /** Absent for a short answer. */
  choices?: string[];
  answer: string;
  explanation: string;
  hints: [string, string];
  page: number;
};

/** The sample questions, in the language of the given texts. */
export function sampleQuestions({ quiz: { samples } }: Text): Question[] {
  return [
    { id: "q1", level: "easy", ...samples.q1, answer: samples.q1.choices[1]!, page: 1 },
    { id: "q2", level: "easy", ...samples.q2, answer: "2", page: 2 },
    { id: "q3", level: "medium", ...samples.q3, answer: "0", page: 3 },
  ];
}

const normalize = (text: string) => text.trim().toLowerCase().replace(",", ".").replace(/\s+/g, " ");

/** Checked locally, until the server checks short answers. */
export const isCorrect = (question: Question, answer: string) =>
  normalize(answer) === normalize(question.answer);
