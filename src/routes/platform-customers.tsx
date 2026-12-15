import { PlatformAccountMenu } from '@/components/PlatformAccountMenu'
import { getPlatformNavigationRole } from '@/lib/platform-navigation.functions'
import { canRegisterCustomers, registerPlatformCustomer } from '@/lib/platform-customer-registration.functions'

import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'

import {
  getMyPlatformMemberships,
} from '@/lib/platform-memberships.functions'

import {
  getAuthorizedCustomerRoute,
} from '@/lib/platform-customer-routing.functions'

type Customer = Awaited<
  ReturnType<typeof getMyPlatformMemberships>
>[number]

export const Route = createFileRoute('/platform-customers')({
  component: PlatformCustomers,
})

function PlatformCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [globalRole, setGlobalRole] = useState<string|null>(null)
  useEffect(() => { void getPlatformNavigationRole().then(r=>setGlobalRole(r.role)).catch(()=>setGlobalRole(null)) }, [])
  const [mayRegister, setMayRegister] = useState(false)
  const [showRegistration, setShowRegistration] = useState(false)
  const [customerCode, setCustomerCode] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [websiteSlug, setWebsiteSlug] = useState('')
  const [resources,setResources] = useState(false)
  const [personnel,setPersonnel] = useState(false)
  const [registering, setRegistering] = useState(false)
  const [registrationMessage, setRegistrationMessage] = useState<string | null>(null)
  useEffect(() => {
    void canRegisterCustomers().then(setMayRegister).catch(() => setMayRegister(false))
  }, [])
  const [authenticated, setAuthenticated] = useState(false)
  const [linking, setLinking] = useState(false)
  const [linkMessage, setLinkMessage] = useState<string | null>(null)

  async function linkGoogle() {
    if (linking || !authenticated) return
    setLinking(true)
    setLinkMessage(null)
    try {
      const callbackURL = new URL('/platform-customers', window.location.origin)
      callbackURL.searchParams.set('googleLink', 'complete')
      const errorCallbackURL = new URL('/platform-customers', window.location.origin)
      errorCallbackURL.searchParams.set('googleLink', 'failed')
      const response = await fetch('/api/platform-auth/link-social', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'google', callbackURL: callbackURL.href, errorCallbackURL: errorCallbackURL.href }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok || !result?.url) throw new Error(result?.message || 'Unable to link Google account')
      window.location.assign(result.url)
    } catch (err) {
      setLinkMessage(err instanceof Error ? err.message : 'Unable to link Google account')
      setLinking(false)
    }
  }

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    getMyPlatformMemberships()
      .then(result => {
        if (active) {
          setCustomers(result)
          setAuthenticated(true)
          const params = new URLSearchParams(window.location.search)
          if (params.has('googleLink')) {
            setLinkMessage(params.has('error') || params.get('googleLink') === 'failed'
              ? 'Google linking failed. Sign in with your password and retry with the matching Google account.'
              : 'Google linking flow returned. Sign out and test Google sign-in to confirm.')
            params.delete('googleLink')
            params.delete('error')
            window.history.replaceState(window.history.state, '', window.location.pathname + (params.size ? '?' + params.toString() : '') + window.location.hash)
          }
        }
      })
      .catch(err => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load customers',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  async function openCustomer(customerId: string) {
    // Open synchronously from the click so popup blockers do not block it.
    const tab = window.open('about:blank', '_blank')
    if (tab) tab.opener = null
    setError(null)

    try {
      const route = await getAuthorizedCustomerRoute({ data: { customerId } })
      const destination = new URL(route.websiteUrl)
      if (destination.protocol !== 'https:' ||
          !/^[a-z0-9-]+\.safeguard-rms\.com$/.test(destination.hostname)) {
        throw new Error('Invalid customer website')
      }
      if (tab && !tab.closed) {
        tab.location.replace(destination.href)
      } else {
        // Browser popup blocking: use a standard new-tab link as fallback.
        setError('Your browser blocked the new tab. Allow pop-ups for SafeGuard-RMS and try again.')
      }
    } catch (err) {
      if (tab && !tab.closed) tab.close()
      setError(err instanceof Error ? err.message : 'Customer access denied')
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground flex">
      {globalRole && <aside className="w-56 shrink-0 border-r p-4 flex flex-col gap-3 sticky top-0 h-screen" aria-label="Platform navigation"><a href="/platform-customers" aria-current="page" className="block font-medium">Platform Customers</a><a href="/platform-users" className="block text-sm">Platform User Management</a><PlatformAccountMenu role={globalRole}/></aside>}
      <div className="flex-1 min-w-0 p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-3xl font-semibold">
            SafeGuard-RMS Platform
          </h1>
          <p className="mt-2 text-muted-foreground">Customer Directory</p>

        </div>
        {authenticated && (
          <section className="space-y-2 rounded-lg border p-4">
            <h2 className="font-semibold">Platform sign-in methods</h2>
            <p className="text-sm text-muted-foreground">Link the Google account matching your platform email. Your password remains available.</p>
            <button type="button" disabled={linking} onClick={() => void linkGoogle()} className="rounded border px-3 py-2 disabled:opacity-50">
              {linking ? 'Connecting...' : 'Link Google Account'}
            </button>
            {linkMessage && <p role="status" className="text-sm">{linkMessage}</p>}
          </section>
        )}
        {mayRegister && (
          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Customer Registration</h2>
              <button type="button" className="rounded border px-3 py-2" onClick={() => setShowRegistration(value => !value)}>
                {showRegistration ? 'Cancel' : 'Create Customer'}
              </button>
            </div>
            {registrationMessage && <p role="status" className="text-sm">{registrationMessage}</p>}
            {showRegistration && (
              <form className="grid gap-3" onSubmit={async event => {
                event.preventDefault()
                setRegistering(true)
                setRegistrationMessage(null)
                try {
                  await registerPlatformCustomer({ data: { customerCode, name: customerName, websiteSlug, resources, personnel } })
                  setCustomers(await getMyPlatformMemberships())
                  setRegistrationMessage('Customer registered successfully.')
                  setCustomerCode(''); setCustomerName(''); setWebsiteSlug('')
                  setShowRegistration(false); setResources(false); setPersonnel(false)
                } catch (err) {
                  setRegistrationMessage(err instanceof Error ? err.message : 'Registration failed')
                } finally { setRegistering(false) }
              }}>
                <input aria-label="Customer code" required placeholder="Customer code (DEV002)" className="rounded border bg-background p-2" value={customerCode} onChange={e => setCustomerCode(e.target.value)} />
                <input aria-label="Customer name" required placeholder="Customer name" className="rounded border bg-background p-2" value={customerName} onChange={e => setCustomerName(e.target.value)} />
                <input aria-label="Portal slug" required placeholder="Portal slug (dev002)" className="rounded border bg-background p-2" value={websiteSlug} onChange={e => setWebsiteSlug(e.target.value)} />
                <label><input type="checkbox" checked={resources} onChange={e=>setResources(e.target.checked)}/> Resources</label><label><input type="checkbox" checked={personnel} onChange={e=>setPersonnel(e.target.checked)}/> Personnel</label><button type="submit" disabled={registering} className="rounded bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">Register Customer</button>
              </form>
            )}
          </div>
        )}

        {error && (
          <div role="alert" className="space-y-2 rounded border p-4 text-destructive">
            <p>{error}</p>
            {error === 'Platform authentication required' && (
              <a className="inline-block rounded border px-3 py-2 text-sm underline" href="/platform-login">
                Sign in to the central platform
              </a>
            )}
          </div>
        )}

        {loading ? (
          <p>Loading customers...</p>
        ) : customers.length === 0 ? (
          <p>No customers available for this account.</p>
        ) : (
          <div className="grid gap-4">
            {customers.map(customer => (
              <div
                key={customer.customerId}
                className="flex items-center justify-between rounded-lg border p-5"
              >
                <div>
                  <h2 className="font-semibold">
                    {customer.customerName}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {customer.customerCode}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {customer.customerRole ??
                      customer.platformRole ??
                      'Directory access'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                {customer.platformRole && <a href={`/platform-edit-customer?customerId=${encodeURIComponent(customer.customerId)}`} className="rounded border px-4 py-2">Edit Customer</a>}
                {customer.platformRole === 'support' ? (
                  <a href={`/platform-support-customer?customerId=${encodeURIComponent(customer.customerId)}`}
                    className="rounded border px-4 py-2">Support Overview</a>
                ) : (
                  <button type="button" disabled={customer.customerRole === null && customer.platformRole !== 'backend'}
                    onClick={() => openCustomer(customer.customerId)}
                    className="rounded bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">
                    {customer.customerRole === null && customer.platformRole !== 'backend' ? 'Not assigned' : 'Open Customer'}
                  </button>
                )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div></main>
  )
}
