import { useState } from "react";
import { askTutor } from "../../api/tutor";
import type { Conversation, Conversations, Message } from "./conversations";

export type Tutor = {
  isThinking: (conversationId: string) => boolean;
  /** Add the question, then the answer when it comes. */
  ask: (conversation: Conversation, question: string) => Promise<void>;
};

export function useTutor({ addMessage }: Conversations): Tutor {
  const [thinking, setThinking] = useState<ReadonlySet<string>>(new Set());

  async function ask({ id }: Conversation, question: string) {
    addMessage(id, newMessage("student", question));
    setThinking((ids) => new Set(ids).add(id));
    try {
      addMessage(id, newMessage("tutor", await askTutor(question)));
    } finally {
      setThinking((ids) => new Set([...ids].filter((other) => other !== id)));
    }
  }

  return { isThinking: (id) => thinking.has(id), ask };
}

function newMessage(author: Message["author"], text: string): Message {
  return { id: crypto.randomUUID(), author, text };
}
