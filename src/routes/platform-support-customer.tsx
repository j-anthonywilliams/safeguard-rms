import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { getSupportCustomerSummary } from '@/lib/platform-support-customer.functions'

type Summary = Awaited<ReturnType<typeof getSupportCustomerSummary>>
export const Route = createFileRoute('/platform-support-customer')({ component: SupportCustomer })
function SupportCustomer() {
  const [summary, setSummary] = useState<Summary | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('customerId')
    if (!id) { setError('Customer ID missing'); return }
    void getSupportCustomerSummary({ data: { customerId: id } })
      .then(setSummary).catch(() => setError('Customer unavailable or access denied'))
  }, [])
  return <main className="mx-auto max-w-2xl space-y-5 p-8">
    <Link to="/platform-customers" className="underline">Return to Customer Management</Link>
    <h1 className="text-2xl font-semibold">Support customer overview</h1>
    {error && <p role="alert">{error}</p>}
    {!error && !summary && <p>Loading...</p>}
    {summary && <section className="rounded border p-5 space-y-2">
      <h2 className="text-xl font-semibold">{summary.customerName}</h2>
      <p>Customer code: {summary.customerCode}</p>
      <p>Portal identifier: {summary.websiteSlug}</p>
      <p>Status: {summary.status}</p>
      <p className="text-sm">Operational records and customer modules are not available to Support.</p>
    </section>}
  </main>
}
