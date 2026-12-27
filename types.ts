import type { Message } from './types'

// Réponse simulée. Remplace le contenu par un appel à TON backend,
// qui lui appelle l'IA (ne mets jamais la clé API dans le front).
export async function askTutor(subject: string, history: Message[]): Promise<string> {
  await new Promise((r) => setTimeout(r, 600))
  const last = history[history.length - 1].text
  return `(démo ${subject}) Tu as écrit : « ${last} ». Qu’est-ce que tu as déjà essayé ?`
}
