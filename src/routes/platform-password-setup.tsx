import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { provisionOwnCustomerPassword } from '@/lib/platform-password-setup.functions'

export const Route = createFileRoute('/platform-password-setup')({ component: PasswordSetup })
function PasswordSetup() {
  const [customerId, setCustomerId] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function submit() {
    setBusy(true); setMessage('')
    try {
      await provisionOwnCustomerPassword({ data: { customerId, newPassword: password } })
      setPassword(''); setMessage('Password configured for your existing customer account.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Password setup failed')
    } finally { setBusy(false) }
  }
  return <main className="mx-auto max-w-md space-y-4 p-8">
    <h1 className="text-2xl font-semibold">Set existing customer password</h1>
    <p>Sign in to the central platform with your verified Backend account first.
      This can only add a password to your own existing customer account.</p>
    <label className="block">Internal customer ID
      <input className="w-full rounded border p-2" value={customerId}
        onChange={e => setCustomerId(e.target.value)} /></label>
    <label className="block">New password (12–128 characters)
      <input className="w-full rounded border p-2" type="password" autoComplete="new-password"
        value={password} onChange={e => setPassword(e.target.value)} /></label>
    <button className="rounded bg-primary px-4 py-2 text-primary-foreground"
      disabled={busy || password.length < 12 || !customerId} onClick={() => void submit()}>
      {busy ? 'Saving...' : 'Set password'}</button>
    {message && <p role="status">{message}</p>}
  </main>
}
