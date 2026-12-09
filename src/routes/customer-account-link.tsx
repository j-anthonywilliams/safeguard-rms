import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export const Route = createFileRoute('/customer-account-link')({
  component: CustomerAccountLink,
})

function CustomerAccountLink() {
  const { data: session, isPending } = authClient.useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function signInExisting() {
    if (busy) return
    setBusy(true)
    setMessage(null)
    try {
      const result = await authClient.signIn.email({ email, password })
      if (result.error) throw new Error(result.error.message || 'Sign-in failed')
      // Refresh the current customer session before allowing account linking.
      window.location.replace('/customer-account-link')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sign-in failed')
      setBusy(false)
    }
  }

  async function signInWithGoogle() {
    if (busy) return
    setBusy(true)
    setMessage(null)
    try {
      // Sign in to the EXISTING customer identity before explicit OIDC linking.
      // The customer Google callback must be authorized in Google Cloud.
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: `${window.location.origin}/customer-account-link`,
        errorCallbackURL: `${window.location.origin}/customer-account-link`,
      })
      if (result.error) throw new Error(result.error.message || 'Google sign-in failed')
      if (result.data?.url) window.location.assign(result.data.url)
      else throw new Error('Google did not return a sign-in destination')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Google sign-in failed')
      setBusy(false)
    }
  }

  async function addPassword() {
    if (busy || !session?.user) return
    if (newPassword.length < 12) {
      setMessage('Use a password of at least 12 characters')
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      // Better Auth's authenticated set-password endpoint adds a credential
      // to the CURRENT user; it does not create a second identity.
      const response = await fetch('/api/auth/set-password', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.message || 'Unable to set password')
      setNewPassword('')
      setMessage('Password added to your existing customer account.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to set password')
    } finally {
      setBusy(false)
    }
  }

  async function linkPlatform() {
    if (busy || !session?.user) return
    setBusy(true)
    setMessage(null)
    try {
      // Better Auth requires an existing customer session for explicit linking.
      // The central provider must return the same verified email address.
      const result = await authClient.linkSocial({
        provider: 'safeguard-platform',
        callbackURL: `${window.location.origin}/customer-account-link?linked=1`,
      })
      if (result.error) throw new Error(result.error.message || 'Account linking failed')
      if (!result.data?.url) throw new Error('No authorization URL returned')
      window.location.assign(result.data.url)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Account linking failed')
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-5 p-6">
      <h1 className="text-2xl font-semibold">Link your existing customer account</h1>
      <p className="text-sm text-muted-foreground">
        Sign in to your existing customer account first. Linking preserves your customer identity and permissions.
      </p>
      {isPending ? <p>Checking customer session...</p> : session?.user ? (
        <section className="space-y-4 rounded-lg border p-5">
          <p>Signed in as <strong>{session.user.email}</strong></p>
          {new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '').has('linked') && (
            <p>Returned from platform authorization. Verify the linked provider in your account settings.</p>
          )}
          <div className="space-y-2">
            <label className="block text-sm" htmlFor="link-new-password">Add a password to this account (optional)</label>
            <Input id="link-new-password" type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
            <Button variant="outline" disabled={busy || newPassword.length < 12} onClick={() => void addPassword()}>Set password for existing account</Button>
          </div>
          <Button disabled={busy} onClick={() => void linkPlatform()}>
            {busy ? 'Connecting...' : 'Link SafeGuard-RMS platform identity'}
          </Button>
          <p className="text-xs text-muted-foreground">Only link an identity you control. The platform email must match your customer account.</p>
        </section>
      ) : (
        <section className="space-y-3 rounded-lg border p-5">
          <label className="block text-sm" htmlFor="link-email">Existing customer email</label>
          <Input id="link-email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} />
          <label className="block text-sm" htmlFor="link-password">Existing customer password</label>
          <Input id="link-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
          <Button disabled={busy || !email || !password} onClick={() => void signInExisting()}>
            {busy ? 'Signing in...' : 'Sign in to existing account'}
          </Button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />OR<span className="h-px flex-1 bg-border" /></div>
          <Button variant="outline" disabled={busy} onClick={() => void signInWithGoogle()}>Continue with Google (existing account)</Button>
          <p className="text-xs text-muted-foreground">Both methods use your existing customer identity. Google sign-in requires an authorized customer Google callback; it does not automatically link a different account.</p>
        </section>
      )}
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      <a className="text-sm underline" href="/app">Return to customer portal</a>
    </main>
  )
}
