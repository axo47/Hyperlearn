import { useState } from "react";
import { askTutor } from "../../api/tutor";
import type { Attachment, Conversation, Conversations, Message } from "./conversations";

export type Tutor = {
  /** A conversation, or the question of a thread. */
  isThinking: (id: string) => boolean;
  /** The answer as it arrives. */
  draftOf: (id: string) => string | undefined;
  /** Set when the answer was cut: asks again, without repeating the question. */
  retryOf: (id: string) => (() => void) | undefined;
  /** Add the question, then the answer when it comes. */
  ask: (conversation: Conversation, question: string, files?: Attachment[], parentId?: string) => Promise<void>;
};

export function useTutor({ addMessage }: Conversations): Tutor {
  const [thinking, setThinking] = useState<ReadonlySet<string>>(new Set());

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [retries, setRetries] = useState<Record<string, () => void>>({});

  async function ask({ id }: Conversation, question: string, files?: Attachment[], parentId?: string) {
    addMessage(id, { ...newMessage("student", question), ...(files && { files }) }, parentId);
    const asked = question || (files ?? []).map((f) => f.name).join(", ");
    // Simulated: the real tutor will say which page it read.
    const source = files?.[0] && { name: files[0].name, page: 1 };
    await answer(id, parentId, asked, source);
  }

  async function answer(id: string, parentId: string | undefined, asked: string, source?: Message["source"]) {
    const key = parentId ?? id;
    setRetries((all) => without(all, key));
    setThinking((ids) => new Set(ids).add(key));
    try {
      const reply = await askTutor(asked, (partial) => setDrafts((all) => ({ ...all, [key]: partial })));
      addMessage(id, { ...newMessage("tutor", reply), ...(source && { source }) }, parentId);
    } catch {
      setRetries((all) => ({ ...all, [key]: () => void answer(id, parentId, asked, source) }));
    } finally {
      setDrafts((all) => without(all, key));
      setThinking((ids) => new Set([...ids].filter((other) => other !== key)));
    }
  }

  return {
    isThinking: (id) => thinking.has(id),
    draftOf: (id) => drafts[id],
    retryOf: (id) => retries[id],
    ask,
  };
}

function without<Value>(all: Record<string, Value>, key: string) {
  return Object.fromEntries(Object.entries(all).filter(([other]) => other !== key));
}

function newMessage(author: Message["author"], text: string): Message {
  return { id: crypto.randomUUID(), author, text };
}
