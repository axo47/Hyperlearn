export type Usage = { input_tokens: number; output_tokens: number }
export type Message = { role: 'user' | 'tutor'; text: string; usage?: Usage }
export const TAGS = ['Cours', 'Exercice', 'Examen', 'À revoir'] as const
export const MODELS = [
  { id: 'claude', label: 'Claude' },
  { id: 'open-weight', label: 'Modèle open-weight' },
]
export type Conversation = {
  id: string; title: string; messages: Message[]
  tag: string; summary?: string; parentId?: string; quote?: string
}
export type Subject = { id: string; name: string; color: string; conversations: Conversation[] }
export type Pdf = { name: string; url: string }
