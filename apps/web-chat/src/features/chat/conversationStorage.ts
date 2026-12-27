import type { Conversation, Message, Subject } from "./conversations";

/** What one account keeps in this browser. */
export type Kept = { subjects: Subject[]; conversations: Conversation[] };

export type Store = {
  get: () => Kept;
  /** False while the browser refuses to keep the last change. */
  isSaved: () => boolean;
  /** `update` returns the same object when there is nothing to change. */
  change: (update: (kept: Kept) => Kept) => void;
  forget: () => void;
  subscribe: (listener: () => void) => () => void;
};

const nothing: Kept = { subjects: [], conversations: [] };

const stores = new Map<string, Store>();

/** Always the same store for an account, so that every caller sees the same thing. */
export function storeOf(email: string): Store {
  let store = stores.get(email);
  if (!store) {
    store = createStore(`easylearn:conversations:${email}`);
    stores.set(email, store);
  }
  return store;
}

function createStore(key: string): Store {
  let kept = nothing;
  /** The stored text that `kept` comes from. */
  let source: string | null = null;
  /** The browser refused the last write (full or blocked): only the memory is right. */
  let unsaved = false;
  const listeners = new Set<() => void>();

  function refresh() {
    if (unsaved) return;
    let stored: string | null;
    try {
      stored = localStorage.getItem(key);
    } catch {
      return; // Blocked by the browser: go on with the memory.
    }
    if (stored === source) return;
    source = stored;
    kept = parse(stored);
  }

  function save() {
    const written = JSON.stringify(kept);
    try {
      localStorage.setItem(key, written);
      source = written;
      unsaved = false;
    } catch {
      unsaved = true;
    }
  }

  function notifyAfter(action: () => void) {
    const before = { kept, unsaved };
    action();
    if (kept === before.kept && unsaved === before.unsaved) return;
    for (const listener of listeners) listener();
  }

  function onStorage(event: StorageEvent) {
    // No key means that everything was cleared.
    if (event.key !== key && event.key !== null) return;
    // Forgotten in another tab: this one must not write it back.
    if (event.newValue === null) unsaved = false;
    notifyAfter(refresh);
  }

  refresh();

  return {
    get: () => kept,
    isSaved: () => !unsaved,
    change: (update) =>
      notifyAfter(() => {
        // Another tab may have written since: start from what is stored, not from the memory.
        refresh();
        const next = update(kept);
        if (next === kept) return;
        kept = next;
        save();
      }),
    forget: () =>
      notifyAfter(() => {
        try {
          localStorage.removeItem(key);
        } catch {
          // Blocked by the browser: nothing was stored either.
        }
        kept = nothing;
        source = null;
        unsaved = false;
      }),
    subscribe: (listener) => {
      if (listeners.size === 0) {
        window.addEventListener("storage", onStorage);
        // Nobody was following the other tabs until now.
        refresh();
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
  };
}

function parse(stored: string | null): Kept {
  if (stored === null) return nothing;
  try {
    return readKept(JSON.parse(stored));
  } catch {
    return nothing;
  }
}

/** Leaves out only what cannot be read: the next change writes the rest back. */
function readKept(value: unknown): Kept {
  if (!isObject(value)) return nothing;
  const subjects = asList(value.subjects).filter(isSubject);
  const ids = new Set<string | null>(subjects.map(({ id }) => id));
  const conversations = asList(value.conversations)
    .filter(isConversation)
    // Without its subject, a conversation would show nowhere.
    .map((one) => (ids.has(one.subjectId) ? one : { ...one, subjectId: null }));
  return { subjects, conversations };
}

function isSubject(value: unknown): value is Subject {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.color === "string"
  );
}

function isConversation(value: unknown): value is Conversation {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    (value.subjectId === null || typeof value.subjectId === "string") &&
    Array.isArray(value.messages) &&
    value.messages.every(isMessage)
  );
}

function isMessage(value: unknown): value is Message {
  return (
    isObject(value) &&
    typeof value.id === "string" &&
    (value.author === "student" || value.author === "tutor") &&
    typeof value.text === "string" &&
    (value.replies === undefined || (Array.isArray(value.replies) && value.replies.every(isMessage))) &&
    (value.files === undefined ||
      (Array.isArray(value.files) &&
        value.files.every((f) => isObject(f) && typeof f.id === "string" && typeof f.name === "string")))
  );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}
