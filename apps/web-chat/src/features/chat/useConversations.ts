import { useMemo, useSyncExternalStore } from "react";
import { type Store, storeOf } from "./conversationStorage";
import type { Conversation, Conversations, Subject } from "./conversations";

/** Each one stands out (3:1) on the side bar and on a hovered line, in light and in dark. */
const COLORS = ["#2a8a68", "#c85b3e", "#3d7fc0", "#9a68c0", "#9a7a1c", "#c4528a"] as const;

const TITLE_LENGTH = 50;

/** Conversations kept in this browser, separately for each account. */
export function useConversations(email: string): Conversations {
  const store = storeOf(email);
  const kept = useSyncExternalStore(store.subscribe, store.get);
  const isSaved = useSyncExternalStore(store.subscribe, store.isSaved);
  const actions = useMemo(() => actionsOn(store), [store]);
  return { ...kept, isSaved, ...actions };
}

/** Remove everything this browser keeps for an account. */
export function forgetConversations(email: string): void {
  storeOf(email).forget();
}

function actionsOn(store: Store): Omit<Conversations, "subjects" | "conversations" | "isSaved"> {
  return {
    addSubject: (name) =>
      store.change((kept) => {
        const color = colorAfter(kept.subjects.at(-1));
        return { ...kept, subjects: [...kept.subjects, { id: crypto.randomUUID(), name, color }] };
      }),

    renameSubject: (id, name) =>
      store.change((kept) => ({
        ...kept,
        subjects: kept.subjects.map((subject) => (subject.id === id ? { ...subject, name } : subject)),
      })),

    removeSubject: (id) =>
      store.change((kept) => ({
        subjects: kept.subjects.filter((subject) => subject.id !== id),
        conversations: kept.conversations.filter(({ subjectId }) => subjectId !== id),
      })),

    addConversation: (firstQuestion, subjectId) => {
      const conversation: Conversation = {
        id: crypto.randomUUID(),
        title: titleFrom(firstQuestion),
        subjectId,
        messages: [],
      };
      store.change((kept) => {
        // Another tab may have removed the subject: the conversation would show nowhere.
        if (!kept.subjects.some(({ id }) => id === subjectId)) conversation.subjectId = null;
        return { ...kept, conversations: [conversation, ...kept.conversations] };
      });
      return conversation;
    },

    renameConversation: (id, title) =>
      store.change((kept) => ({
        ...kept,
        conversations: kept.conversations.map((conversation) =>
          conversation.id === id ? { ...conversation, title } : conversation,
        ),
      })),

    removeConversation: (id) =>
      store.change((kept) => ({
        ...kept,
        conversations: kept.conversations.filter((conversation) => conversation.id !== id),
      })),

    addMessage: (conversationId, message, parentId) =>
      store.change((kept) => {
        const conversation = kept.conversations.find(({ id }) => id === conversationId);
        if (!conversation) return kept;
        const messages = parentId
          ? conversation.messages.map((one) =>
              one.id === parentId ? { ...one, replies: [...(one.replies ?? []), message] } : one,
            )
          : [...conversation.messages, message];
        const updated = { ...conversation, messages };
        const others = kept.conversations.filter((other) => other !== conversation);
        return { ...kept, conversations: [updated, ...others] };
      }),
  };
}

function colorAfter(last: Subject | undefined): string {
  const index = COLORS.findIndex((color) => color === last?.color);
  return COLORS[(index + 1) % COLORS.length] ?? COLORS[0];
}

function titleFrom(question: string): string {
  const [firstLine = ""] = question.trim().split(/[\r\n]/, 1);
  const line = firstLine.replace(/\s+/g, " ").trim();
  let title = "";
  let length = 0;
  // By visible characters: an emoji or an accent can be several units long.
  for (const { segment } of new Intl.Segmenter().segment(line)) {
    if (length === TITLE_LENGTH) return `${title.trimEnd()}…`;
    title += segment;
    length += 1;
  }
  return title;
}
