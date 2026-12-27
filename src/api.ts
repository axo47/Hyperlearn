// Seul fichier qui parle au backend. Sans VITE_API_URL, tout est simulé.
import type { Message, Usage } from './types'

const URL_API = import.meta.env.VITE_API_URL as string | undefined

async function post<T>(path: string, body: unknown): Promise<T> {
  const r = await fetch(URL_API + path, {
    method: 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
  if (!r.ok) throw new Error(`Erreur ${r.status}`)
  return r.json()
}

export async function login(email: string, password: string): Promise<void> {
  if (URL_API) await post('/login', { email, password })
}

export async function askTutor(
  model: string, subject: string, messages: Message[], context?: string,
): Promise<{ text: string; usage?: Usage }> {
  if (URL_API) return post('/chat', { model, subject, messages, context })
  return { text: `(démo ${subject}) Qu’est-ce que tu as déjà essayé ?` }
}

export async function summarize(model: string, messages: Message[]): Promise<{ text: string }> {
  if (URL_API) return post('/summarize', { model, messages })
  const q = messages.filter((m) => m.role === 'user').map((m) => `• ${m.text.slice(0, 80)}`)
  return { text: `(démo) Points abordés :\n${q.join('\n')}` }
}

export async function register(name: string, email: string, password: string): Promise<void> {
  if (URL_API) await post('/register', { name, email, password })
}
