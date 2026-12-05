
import { getDb } from './db.server'
import { getRequestHostname } from './hostname.server'
import { resolveCustomerHostname } from './customer-hostname.server'

export interface CustomerContext {
  id: string
  customerCode: string
  name: string
}

export async function getCustomerContext(): Promise<CustomerContext> {
  const db = await getDb()

  const result = await db.query<CustomerContext>(
    `
      SELECT
        id,
        customer_code AS "customerCode",
        name
      FROM customer_settings
      WHERE status = 'active'
      LIMIT 2
    `,
  )

  if (result.rows.length !== 1) {
    throw new Error(
      'Customer configuration error: exactly one active customer is required',
    )
  }

  const customer = result.rows[0]
  const hostname = getRequestHostname()
  if (hostname.endsWith('.safeguard-rms.com')) {
    const registered = await resolveCustomerHostname(hostname)
    if (!registered?.provisioned || registered.id !== customer.id ||
        registered.customerCode !== customer.customerCode) {
      throw new Error('Customer hostname does not match the configured database')
    }
  }
  return customer
}
