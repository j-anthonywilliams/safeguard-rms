import { createFileRoute } from '@tanstack/react-router'
import { getAuth } from '@/lib/auth'
import { getCustomerContext } from '@/lib/customer-context.server'

async function handleCustomerAuth(request: Request) {
  try { await getCustomerContext() } catch {
    return new Response('Customer authentication unavailable', { status: 403 })
  }
  return (await getAuth()).handler(request)
}

export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: async ({ request }) => handleCustomerAuth(request),
      POST: async ({ request }) => handleCustomerAuth(request),
    },
  },
})
