// Seul fichier qui parle au backend. En développement, MSW répond à sa place (src/mocks).
import type { Message, Usage } from './types'

export const BASE = (import.meta.env.VITE_API_URL || window.location.origin) + '/api/v1'
export type User = { email: string; name?: string }

export class ApiError extends Error {
  constructor(public status: number) { super(`Erreur ${status}`) }
}

// CSRF : le serveur pose le cookie « csrftoken », on le renvoie dans un en-tête.
const csrf = () => document.cookie.match(/(?:^|; )csrftoken=([^;]*)/)?.[1] ?? ''

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const form = body instanceof FormData
  if (body !== undefined && !form) headers['Content-Type'] = 'application/json'
  if (method !== 'GET') headers['X-CSRF-Token'] = decodeURIComponent(csrf())
  const r = await fetch(BASE + path, {
    method, headers, credentials: 'include',
    body: form ? body : body === undefined ? undefined : JSON.stringify(body),
  })
  if (!r.ok) throw new ApiError(r.status)
  return (r.status === 204 ? undefined : await r.json()) as T
}

export const getMe = () => request<User>('GET', '/me').catch((e) => {
  if (e instanceof ApiError && e.status === 401) return null
  throw e
})
export const login = (email: string, password: string) =>
  request<User>('POST', '/auth/login', { email, password })
export const register = (name: string, email: string, password: string) =>
  request<User>('POST', '/auth/register', { name, email, password })
export const logout = () => request<void>('POST', '/auth/logout')
export const deleteAccount = () => request<void>('DELETE', '/me')

// Routes provisoires : le plan prévoit des threads et des réponses en streaming (jalon 2).
export const askTutor = (model: string, subject: string, messages: Message[], context?: string) =>
  request<{ text: string; usage?: Usage }>('POST', '/chat', { model, subject, messages, context })
export const summarize = (model: string, messages: Message[]) =>
  request<{ text: string }>('POST', '/summarize', { model, messages })
