import { getPlatformDb } from './platform-db.server'

const reserved = new Set(['www', 'login', 'platform', 'admin', 'support'])

export function customerSlug(hostname: string): string | null {
  const match = /^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\.safeguard-rms\.com$/.exec(hostname.trim().toLowerCase())
  return match && !reserved.has(match[1]) ? match[1] : null
}

export async function resolveCustomerHostname(hostname: string) {
  const slug = customerSlug(hostname)
  if (!slug) return null
  const normalized = hostname.trim().toLowerCase()
  const result = await getPlatformDb().query<{
    id: string; customerCode: string; status: string; provisioned: boolean
  }>(
    `SELECT c.id, c.customer_code AS "customerCode", c.status,
       EXISTS (SELECT 1 FROM platform_customer_domains d
         WHERE d.customer_id = c.id AND d.is_active = TRUE
           AND lower(rtrim(regexp_replace(d.domain, '^https://', '', 'i'), '/')) = $1
       ) AS provisioned
     FROM platform_customers c
     WHERE (
       lower(c.website_slug) = $2 OR EXISTS (
         SELECT 1 FROM platform_customer_domains d
         WHERE d.customer_id = c.id
           AND lower(rtrim(regexp_replace(d.domain, '^https://', '', 'i'), '/')) = $1
       )
     )
     LIMIT 2`,
    [normalized, slug],
  )
  // Ambiguous ownership must never select a customer arbitrarily.
  return result.rows.length === 1 && result.rows[0].status === 'active' ? result.rows[0] : null
}

export async function isRegisteredCustomerHostname(hostname: string): Promise<boolean> {
  return (await resolveCustomerHostname(hostname))?.provisioned === true
}
