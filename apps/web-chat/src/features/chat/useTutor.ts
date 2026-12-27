import { useState } from "react";
import { askTutor } from "../../api/tutor";
import type { Attachment, Conversation, Conversations, Message } from "./conversations";

export type Tutor = {
  /** A conversation, or the question of a thread. */
  isThinking: (id: string) => boolean;
  /** Add the question, then the answer when it comes. */
  ask: (conversation: Conversation, question: string, files?: Attachment[], parentId?: string) => Promise<void>;
};

export function useTutor({ addMessage }: Conversations): Tutor {
  const [thinking, setThinking] = useState<ReadonlySet<string>>(new Set());

  async function ask({ id }: Conversation, question: string, files?: Attachment[], parentId?: string) {
    const key = parentId ?? id;
    addMessage(id, { ...newMessage("student", question), ...(files && { files }) }, parentId);
    setThinking((ids) => new Set(ids).add(key));
    try {
      const asked = question || (files ?? []).map((f) => f.name).join(", ");
      addMessage(id, newMessage("tutor", await askTutor(asked)), parentId);
    } finally {
      setThinking((ids) => new Set([...ids].filter((other) => other !== key)));
    }
  }

  return { isThinking: (id) => thinking.has(id), ask };
}

function newMessage(author: Message["author"], text: string): Message {
  return { id: crypto.randomUUID(), author, text };
}
