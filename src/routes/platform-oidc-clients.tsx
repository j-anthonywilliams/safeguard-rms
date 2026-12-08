import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { createCustomerOidcClient, importExistingCustomerOidcClient } from '@/lib/platform-oidc-client.functions'

export const Route = createFileRoute('/platform-oidc-clients')({ component: OidcClientRegistration })

function OidcClientRegistration() {
  const [customerId, setCustomerId] = useState('')
  const [result, setResult] = useState<Awaited<ReturnType<typeof createCustomerOidcClient>> | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [existingClientId, setExistingClientId] = useState('')
  const [existingClientSecret, setExistingClientSecret] = useState('')
  const [stored, setStored] = useState(false)
  async function create() {
    setBusy(true)
    setError('')
    setResult(null)
    try {
      setResult(await createCustomerOidcClient({ data: { customerId } }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Registration failed')
    } finally {
      setBusy(false)
    }
  }
  async function importExisting() {
    setBusy(true); setError(''); setStored(false)
    try {
      await importExistingCustomerOidcClient({ data: { customerId, clientId: existingClientId, clientSecret: existingClientSecret } })
      setExistingClientSecret(''); setStored(true)
    } catch (e) { setError(e instanceof Error ? e.message : 'Import failed') }
    finally { setBusy(false) }
  }
  return <main className="mx-auto max-w-2xl space-y-4 p-8">
    <Link to="/platform-customers" className="underline">Customer Management</Link>
    <h1 className="text-2xl font-semibold">Register customer OIDC client</h1>
    <p>Backend-only. Create credentials for an active customer. Each customer currently needs a separate registered callback.</p>
    <label className="block">Internal customer ID
      <input className="block w-full rounded border p-2" value={customerId} onChange={e => setCustomerId(e.target.value)} />
    </label>
    <button type="button" className="rounded border px-4 py-2" disabled={busy || !customerId} onClick={() => void create()}>{busy ? 'Registering...' : 'Register client'}</button>
    <section className="space-y-2 rounded border p-4">
      <h2 className="font-semibold">Import previously registered client</h2>
      <p className="text-sm">Use the customer ID above and the existing client credentials. Do not register a duplicate client.</p>
      <label className="block">Existing Client ID
        <input className="block w-full rounded border p-2" value={existingClientId} onChange={e => setExistingClientId(e.target.value)} />
      </label>
      <label className="block">Existing Client Secret
        <input type="password" autoComplete="off" className="block w-full rounded border p-2" value={existingClientSecret} onChange={e => setExistingClientSecret(e.target.value)} />
      </label>
      <button type="button" className="rounded border px-4 py-2" disabled={busy || !customerId || !existingClientId || !existingClientSecret} onClick={() => void importExisting()}>Store existing credentials securely</button>
      {stored && <p role="status">Credentials stored in the platform registry.</p>}
    </section>
    {error && <p role="alert">{error}</p>}
    {result && <section className="space-y-2 rounded border p-4">
      <p><strong>Client ID:</strong> <code className="break-all">{result.clientId}</code></p>
      <p><strong>Client secret (copy now):</strong> <code className="break-all">{result.clientSecret}</code></p>
      <p><strong>Callback:</strong> <code className="break-all">{result.redirectUri}</code></p>
      <p>Store the secret securely. Do not commit it or share it in chat.</p>
    </section>}
  </main>
}
