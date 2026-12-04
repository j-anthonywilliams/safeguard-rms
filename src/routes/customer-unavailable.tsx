import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/customer-unavailable')({
  component: CustomerUnavailable,
})

function CustomerUnavailable() {
  return (
    <main className="min-h-screen grid place-items-center p-8">
      <section className="max-w-lg space-y-4">
        <h1 className="text-2xl font-semibold">Customer portal unavailable</h1>
        <p>This customer website is not yet connected to its operational environment. Contact your administrator for assistance.</p>
        <a className="underline" href="https://login.safeguard-rms.com">Return to platform login</a>
      </section>
    </main>
  )
}
