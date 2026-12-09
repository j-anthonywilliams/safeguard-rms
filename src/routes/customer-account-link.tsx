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
          <p className="text-xs text-muted-foreground">If your customer account only supports Google, an authenticated legacy Google session or an administrator-assisted verified linking workflow is required. Do not create a new account.</p>
        </section>
      )}
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      <a className="text-sm underline" href="/app">Return to customer portal</a>
    </main>
  )
}
