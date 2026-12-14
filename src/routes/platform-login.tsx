
import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const Route = createFileRoute('/platform-login')({
  component: PlatformLogin,
})

function PlatformLogin() {
  // Global authentication belongs to the central platform, never a customer app.
  useEffect(() => {
    const loginOrigin = 'https://login.safeguard-rms.com'

    const platformOrigin = loginOrigin

    const destination = new URL('/platform-login', platformOrigin)
    if (window.location.origin !== destination.origin) {
      destination.search = window.location.search
      window.location.replace(destination.toString())
    }
  }, [])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [resetToken, setResetToken] = useState('')
  useEffect(() => { setResetToken(new URLSearchParams(window.location.search).get('token') || '') }, [])
  // Better Auth redirects failed social sign-ins back here with ?error=<code>.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('error')
    if (code) setError(describeAuthError(code))
  }, [])
  const signIn = async () => {
    if (busy) return

    setBusy(true)
    setError(null)

    try {
      if (resetToken) {
        const response = await fetch('/api/platform-auth/reset-password', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:resetToken,newPassword:password})})
        if (!response.ok) throw new Error('Password reset failed or expired')
        window.location.replace('/platform-login'); return
      }
      const response = await fetch(
        '/api/platform-auth/sign-in/email',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'same-origin',
          body: JSON.stringify({
            email,
            password,
            rememberMe: true,
          }),
        },
      )

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          result?.message || 'Platform sign-in failed',
        )
      }

      // Preserve the original OIDC authorization request.
      const params = new URLSearchParams(window.location.search)

      if (
        params.has('client_id') &&
        params.has('response_type') &&
        params.has('redirect_uri')
      ) {
        window.location.assign(
          `/api/platform-auth/oauth2/authorize${window.location.search}`,
        )
      } else {
        window.location.assign('/platform-customers')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Authentication failed',
      )
    } finally {
      setBusy(false)
    }
  }

  const signInWithGoogle = async () => {
    if (busy) return
    setBusy(true)
    setError(null)

    try {
      const params = new URLSearchParams(window.location.search)
      const hasOidcRequest =
        params.has('client_id') &&
        params.has('response_type') &&
        params.has('redirect_uri')
      const callbackURL = new URL(
        hasOidcRequest
          ? `/api/platform-auth/oauth2/authorize${window.location.search}`
          : '/platform-customers',
        window.location.origin,
      ).toString()

      const response = await fetch('/api/platform-auth/sign-in/social', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: 'google',
          callbackURL,
          errorCallbackURL: new URL(
            '/platform-login',
            window.location.origin,
          ).toString(),
        }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok || !result?.url) {
        throw new Error(result?.message || 'Google sign-in is unavailable')
      }
      window.location.assign(result.url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed')
      setBusy(false)
    }
  }

  const platformOrigin = 'https://login.safeguard-rms.com'
    if (typeof window !== 'undefined' && window.location.origin !== new URL(platformOrigin).origin) {
      return <main className="p-6 text-sm">Redirecting to platform sign-in...</main>
    }

  if (resetToken) return <main className="mx-auto max-w-md space-y-4 p-8"><h1>Set your new password</h1><Input type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/><Button disabled={busy||password.length<12} onClick={()=>void signIn()}>Reset password</Button>{error&&<p role="alert">{error}</p>}</main>
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            SafeGuard-RMS Platform Login
          </CardTitle>

          <p className="text-sm text-muted-foreground">
            Sign in to access your authorized customer applications.
          </p>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="platform-email"
              className="text-sm font-medium"
            >
              Email
            </label>

            <Input
              id="platform-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={event => setEmail(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="platform-password"
              className="text-sm font-medium"
            >
              Password
            </label>

            <Input
              id="platform-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={event => setPassword(event.target.value)}
            />
          </div>

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <Button
            className="w-full"
            disabled={busy || !email || !password}
            onClick={signIn}
          >
            {busy ? 'Signing in...' : 'Sign In'}
          </Button>
          <Button
            className="w-full"
            variant="outline"
            disabled={busy}
            onClick={signInWithGoogle}
          >
            Continue with Google
          </Button>
          <div className="flex flex-wrap justify-center gap-4 text-xs text-muted-foreground">
            <a className="underline" href="https://safeguard-rms.com/privacy">Privacy Policy</a>
            <a className="underline" href="https://safeguard-rms.com/terms">Terms of Service</a>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  signup_disabled:
    'No SafeGuard-RMS platform account exists for this Google account. Ask an administrator to invite you first.',
  account_not_linked:
    'Your Google account is not linked yet. Sign in with your email and password, then use "Link Google Account" on the next page.',
  unable_to_link_account:
    'Google could not be linked to your account. Make sure your email is verified, then try again.',
  email_not_found:
    'Google did not share an email address for this account.',
  access_denied: 'Google sign-in was cancelled.',
}

function describeAuthError(code: string): string {
  return AUTH_ERROR_MESSAGES[code] ?? `Sign-in failed (${code}). Please try again.`
}
