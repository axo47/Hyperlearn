/** Forme provisoire, à confirmer avec Goat et Hassib (`practice.py`). */
export type Question = {
  id: string;
  level: "facile" | "moyen";
  prompt: string;
  /** Absent pour une réponse courte. */
  choices?: string[];
  answer: string;
  explanation: string;
  hints: [string, string];
  page: number;
};

export const SAMPLE: Question[] = [
  { id: "q1", level: "facile", prompt: "Que représente la dérivée en un point ?",
    choices: ["L’aire sous la courbe", "La pente de la tangente", "La valeur maximale"],
    answer: "La pente de la tangente", explanation: "La dérivée mesure le taux de variation en ce point.",
    hints: ["Pense à une droite qui touche la courbe.", "On parle de son inclinaison."], page: 1 },
  { id: "q2", level: "facile", prompt: "Pour f(x) = x², combien vaut f’(1) ?", answer: "2",
    explanation: "f’(x) = 2x, donc f’(1) = 2.",
    hints: ["Trouve d’abord f’(x).", "f’(x) = 2x."], page: 2 },
  { id: "q3", level: "moyen", prompt: "Pour f(x) = x², en quel x la tangente est-elle horizontale ?",
    answer: "0", explanation: "Une tangente horizontale a une pente nulle : 2x = 0.",
    hints: ["Quelle est la pente d’une droite horizontale ?", "Résous f’(x) = 0."], page: 3 },
];

const clean = (text: string) => text.trim().toLowerCase().replace(",", ".").replace(/\s+/g, " ");

/** Correction locale, en attendant que le serveur corrige les réponses courtes. */
export const isCorrect = (question: Question, answer: string) =>
  clean(answer) === clean(question.answer);
