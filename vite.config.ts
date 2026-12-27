import type { Subject, Conversation } from './types'

export const newConv = (title: string): Conversation => ({
  id: crypto.randomUUID(), title, messages: [],
})

export const initialSubjects: Subject[] = [
  { id: 'math', name: 'Math', color: '#2f5bea', mode: 'chat',
    conversations: [newConv('Cours 1'), newConv('Questions d’examen')] },
  { id: 'chimie', name: 'Chimie', color: '#0f8a6c', mode: 'chat',
    conversations: [newConv('Exercices pratiques')] },
  { id: 'log', name: 'Log', color: '#8a3ffc', mode: 'terminal',
    conversations: [newConv('Session 1')] },
]
