
import { getPlatformDb } from './platform-db.server'

/**
 * Checks whether a customer subdomain is registered and active.
 *
 * This function does not authenticate users or grant
 * access to customer information.
 */
export async function isRegisteredCustomerHostname(
  hostname: string,
): Promise<boolean> {
  const normalized = hostname.trim().toLowerCase()
  const suffix = '.safeguard-rms.com'

  if (!normalized.endsWith(suffix)) {
    return false
  }

  const slug = normalized.slice(0, -suffix.length)

  // Only single-level customer subdomains are supported.
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(slug)) {
    return false
  }

  // System hostnames are never customer portals.
  const reserved = new Set([
    'www',
    'login',
    'platform',
    'admin',
    'support',
  ])

  if (reserved.has(slug)) {
    return false
  }

  const db = getPlatformDb()

  const result = await db.query(
    `
      SELECT 1
      FROM platform_customers c
      JOIN platform_customer_domains d
        ON d.customer_id = c.id
      WHERE lower(c.website_slug) = $1
        AND c.status = 'active'
        AND d.is_active = TRUE
        AND d.is_primary = TRUE
      LIMIT 1
    `,
    [slug],
  )

  return result.rowCount !== null && result.rowCount > 0
}
