import { type RefObject, useEffect, useRef, useState } from "react";
import { type Language, useLanguage } from "../../text/useText";

/** `waiting`: the browser asks for the microphone, or prepares. `finishing`: the last words are coming. */
type Status = "idle" | "waiting" | "listening" | "finishing";

/** What we use of the browser's speech recognition, which TypeScript does not describe. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type Session = { recognition: Recognition; hasStarted: boolean; next: Language | null };

const LAST_WORDS_MS = 1500;

/** The variants that browsers know. The first one is for a student whose browser names none of them. */
const TAGS: Record<Language, [string, ...string[]]> = {
  en: ["en-US", "en-CA", "en-GB", "en-AU"],
  fr: ["fr-FR", "fr-CA"],
};

/** As `useState` gives it. `null` is the language of the app. */
export type LanguageChoice = [Language | null, (language: Language | null) => void];

export type Dictation = ReturnType<typeof useDictation>;

/** Turns speech into text, until the student goes out of `box`. */
export function useDictation(
  box: RefObject<HTMLElement | null>,
  onText: (text: string) => void,
  [chosen, choose]: LanguageChoice,
) {
  const appLanguage = useLanguage();
  const language = chosen ?? appLanguage;
  const [status, setStatus] = useState<Status>("idle");
  /** As the browser names it, and `errors` in the texts. */
  const [error, setError] = useState<string | null>(null);
  const session = useRef<Session | null>(null);

  /** At once, without the last words. Also forgets the error. */
  function drop(code: string | null = null) {
    const recognition = session.current?.recognition;
    session.current = null;
    if (recognition) {
      // Its late events must not change anything.
      recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.abort();
    }
    setStatus("idle");
    setError(code);
  }

  useEffect(() => () => drop(), []);

  function listen(spoken: Language, before: string) {
    drop();
    const BrowserRecognition = findRecognition();
    if (!BrowserRecognition) return;
    const recognition = new BrowserRecognition();
    const current: Session = { recognition, hasStarted: false, next: null };
    let text = before;
    const tags = TAGS[spoken];
    recognition.lang = navigator.languages.find((tag) => tags.includes(tag)) ?? tags[0];
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onstart = () => {
      current.hasStarted = true;
      setStatus("listening");
    };
    recognition.onresult = ({ results }) => {
      // Everything since the start, each time: some browsers send the same results again.
      text = Array.from(results, (result) => result[0]?.transcript.trim() ?? "").reduce(append, before);
      onText(text);
    };
    recognition.onerror = ({ error }) => {
      // Not failures: it just ends.
      if (error === "no-speech" || error === "aborted") return;
      if (error === "language-not-supported") choose(null);
      drop(error);
    };
    recognition.onend = () => {
      drop();
      if (current.next) listen(current.next, text);
    };
    session.current = current;
    setStatus("waiting");
    try {
      recognition.start();
    } catch {
      drop("service-not-allowed");
    }
  }

  /** Keeps the last words, then starts again in `next` if there is one. */
  function finish(next: Language | null = null) {
    const current = session.current;
    if (!current) return;
    const { recognition, hasStarted } = current;
    current.next = next;
    if (!hasStarted) return recognition.onend?.();
    recognition.stop();
    // Some browsers never say that it ended.
    setTimeout(() => recognition.onend?.(), LAST_WORDS_MS);
    setStatus(next ? "waiting" : "finishing");
  }

  const isOn = status === "waiting" || status === "listening";

  // At each render, on purpose: `finish` changes with it.
  useEffect(() => {
    if (!isOn) return;
    const finishIfOutside = (event: Event) => {
      // Its path, because the icon that was clicked may already have been replaced.
      if (!box.current || !event.composedPath().includes(box.current)) finish();
    };
    const away = new AbortController();
    // `click`, because a finger that scrolls the conversation goes nowhere.
    for (const event of ["click", "focusin", "visibilitychange"]) {
      document.addEventListener(event, finishIfOutside, { signal: away.signal });
    }
    // Not before: the question of the browser takes the focus.
    if (status === "listening") window.addEventListener("blur", finishIfOutside, { signal: away.signal });
    return () => away.abort();
  });

  return {
    isSupported: findRecognition() !== undefined,
    status,
    isOn,
    error,
    language,
    /** Adds what is said to `draft`. */
    start: (draft: string) => listen(language, draft),
    changeLanguage: (other: Language) => {
      choose(other);
      finish(other);
    },
    finish,
    drop,
  };
}

function findRecognition(): (new () => Recognition) | undefined {
  const browser = window as Window & {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

/** With a space between, except after an apostrophe or something that opens: `l'`, `f(`, `«`. */
function append(draft: string, words: string): string {
  const isOpen = /(^|[\s'’‘([{«“]|(^|\s)")$/.test(draft);
  return words === "" || isOpen ? draft + words : `${draft} ${words}`;
}
