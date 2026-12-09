
import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

export const Route = createFileRoute('/platform-consent')({
  component: PlatformConsent,
})

function PlatformConsent() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submitConsent(accept: boolean) {
    if (busy) return

    setBusy(true)
    setError(null)

    try {
      const response = await fetch(
        '/api/platform-auth/oauth2/consent',
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            accept,
            oauth_query: window.location.search.substring(1),
            }),
        },
      )

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          result?.message ||
            result?.error_description ||
            'Unable to process consent',
        )
      }

      if (
        typeof result?.url !== 'string' ||
        !result.url
      ) {
        throw new Error('Consent response did not include a destination')
      }

      const destination = new URL(
        result.url,
        window.location.origin,
      )

      // The identity provider determines the redirect.
      // Do not construct a destination from user input.
      if (!['https:', 'http:'].includes(destination.protocol)) {
        throw new Error('Invalid consent redirect')
      }

      window.location.assign(destination.toString())
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Consent failed',
      )
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            SafeGuard-RMS Authorization
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            A registered SafeGuard-RMS application is
            requesting access to your verified identity.
          </p>
        </CardHeader>

        <CardContent className="space-y-4">
          <p className="text-sm">
            Approving allows the requesting application
            to receive the identity information authorized
            by the central SafeGuard-RMS platform.
          </p>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex gap-3">
            <Button
              variant="outline"
              className="flex-1"
              disabled={busy}
              onClick={() => void submitConsent(false)}
            >
              Deny
            </Button>

            <Button
              className="flex-1"
              disabled={busy}
              onClick={() => void submitConsent(true)}
            >
              {busy ? 'Processing...' : 'Approve'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
