import { FormEvent, useState } from 'react'
import { login } from '../api'

export default function Login({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    try {
      await login(String(d.get('email')), String(d.get('password')))
      onDone()
    } catch { setError('Connexion refusée. Vérifie ton courriel et ton mot de passe.') }
  }
  return (
    <form className="login" onSubmit={submit}>
      <h1>Tuteur IA</h1>
      <input name="email" type="email" placeholder="Courriel" required />
      <input name="password" type="password" placeholder="Mot de passe" required />
      <button>Se connecter</button>
      <p role="alert">{error}</p>
    </form>
  )
}
