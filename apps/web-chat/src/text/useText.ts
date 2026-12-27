import { useSyncExternalStore } from "react";
import { en, type Text } from "./en";
import { fr } from "./fr";

/** A new language is a file like `fr.ts`, and its name here. */
const texts = { en, fr } satisfies Record<string, Text>;

export type Language = keyof typeof texts;

/** Whatever the language of the browser. */
const DEFAULT: Language = "en";

const KEY = "easylearn:language";

const listeners = new Set<() => void>();
/** The choice, when the browser refused to keep it. */
let unsaved: Language | null = null;

/** In the language chosen in this browser. The component shows the new one as soon as it changes. */
export function useText(): Text {
  return texts[useLanguage()];
}

export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, readLanguage);
}

/** Outside a component. */
export function readText(): Text {
  return texts[readLanguage()];
}

export function setLanguage(language: Language): void {
  try {
    localStorage.setItem(KEY, language);
    unsaved = null;
  } catch {
    unsaved = language;
  }
  for (const listener of listeners) listener();
}

export function listLanguages(): { language: Language; name: string }[] {
  return Object.keys(texts)
    .filter(isLanguage)
    .map((language) => ({ language, name: texts[language].languageName }));
}

function readLanguage(): Language {
  if (unsaved) return unsaved;
  try {
    const stored = localStorage.getItem(KEY);
    return stored !== null && isLanguage(stored) ? stored : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

function isLanguage(value: string): value is Language {
  return Object.hasOwn(texts, value);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab changed it.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}
