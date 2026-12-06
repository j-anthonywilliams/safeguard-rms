import { createServerFn } from '@tanstack/react-start'
import { requirePlatformSession } from './platform-auth.server'
import { getPlatformRole } from './platform-authorization.server'
import { getPlatformDb } from './platform-db.server'

/** Support-only directory metadata. Never reads a customer database. */
export const getSupportCustomerSummary = createServerFn({ method: 'POST' })
  .inputValidator((data: { customerId: string }) => data)
  .handler(async ({ data }) => {
    const session = await requirePlatformSession()
    const role = await getPlatformRole(session.user.id)
    if (role !== 'support') throw new Error('Support access required')
    if (!data.customerId || data.customerId.length > 128) throw new Error('Invalid customer')
    const result = await getPlatformDb().query<{
      id: string; name: string; customer_code: string; website_slug: string; status: string
    }>(`SELECT id, name, customer_code, website_slug, status
         FROM platform_customers WHERE id = $1 AND status = 'active' LIMIT 1`, [data.customerId])
    const customer = result.rows[0]
    if (!customer) throw new Error('Customer unavailable')
    return {
      customerId: customer.id,
      customerName: customer.name,
      customerCode: customer.customer_code,
      websiteSlug: customer.website_slug,
      status: customer.status,
    }
  })
