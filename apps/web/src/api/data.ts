import type { Subject, Conversation } from "./types";

export const newConv = (
  title: string,
  extra: Partial<Conversation> = {},
): Conversation => ({
  id: crypto.randomUUID(),
  title,
  messages: [],
  tag: "Cours",
  ...extra,
});

export const initialSubjects: Subject[] = [
  {
    id: "math",
    name: "Math",
    color: "#2f5bea",
    conversations: [
      newConv("Cours 1"),
      newConv("Questions d’examen", { tag: "Examen" }),
    ],
  },
  {
    id: "chimie",
    name: "Chimie",
    color: "#0f8a6c",
    conversations: [newConv("Exercices pratiques", { tag: "Exercice" })],
  },
  {
    id: "log",
    name: "Log",
    color: "#8a3ffc",
    conversations: [newConv("Session 1")],
  },
];
