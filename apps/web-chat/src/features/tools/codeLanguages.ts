/** Each language and the extensions of its files. */
export const CODE_LANGUAGES = {
  "C++": ["cpp", "cc", "h", "hpp"],
  Java: ["java"],
  Python: ["py"],
  Other: [],
} satisfies Record<string, string[]>;

export type CodeLanguage = keyof typeof CODE_LANGUAGES;

export const LANGUAGE_NAMES = Object.keys(CODE_LANGUAGES) as CodeLanguage[];

export function detectLanguage(fileName: string): CodeLanguage {
  const extension = fileName.split(".").pop()!.toLowerCase();
  const found = LANGUAGE_NAMES.find((name) => (CODE_LANGUAGES[name] as string[]).includes(extension));
  return found ?? "Other";
}
