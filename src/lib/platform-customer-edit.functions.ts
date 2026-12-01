import { createServerFn } from '@tanstack/react-start'
import { getPlatformDb } from './platform-db.server'
import { requirePlatformSession } from './platform-auth.server'
import { getPlatformRole } from './platform-authorization.server'

async function requireBackend() {
  const session = await requirePlatformSession()
  if (await getPlatformRole(session.user.id) !== 'backend') {
    throw new Error('Customer editing requires Backend access')
  }
}

export const getCustomerEdit = createServerFn({ method: 'GET' })
  .inputValidator((data: { customerId: string }) => data)
  .handler(async ({ data }) => {
    await requireBackend()
    const result = await getPlatformDb().query<{
      customerId: string; customerCode: string; name: string; status: string;
      portalUrl: string; portalActive: boolean;
    }>(`SELECT c.id AS "customerId", c.customer_code AS "customerCode", c.name,
      c.status, coalesce(d.domain, '') AS "portalUrl",
      coalesce(d.is_active, false) AS "portalActive"
      FROM platform_customers c LEFT JOIN platform_customer_domains d
      ON d.customer_id = c.id AND d.is_primary = true WHERE c.id = $1`, [data.customerId])
    if (!result.rows[0]) throw new Error('Customer not found')
    return result.rows[0]
  })

export const saveCustomerEdit = createServerFn({ method: 'POST' })
  .inputValidator((data: { customerId: string; name: string; status: string; portalUrl: string; portalActive: boolean }) => data)
  .handler(async ({ data }) => {
    await requireBackend()
    const name = data.name.trim()
    if (!name || name.length > 150 || !['active', 'inactive', 'suspended'].includes(data.status)) throw new Error('Invalid customer name or status')
    let origin = ''
    if (data.portalUrl.trim()) {
      const raw = data.portalUrl.trim()
      const url = new URL(raw.includes('://') ? raw : `https://${raw}`)
      if (url.protocol !== 'https:' || url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash) throw new Error('Enter an HTTPS portal origin without a path, credentials or query')
      if (!/^[a-z0-9-]+\.(safeguard-rms\.(com|app)|up\.railway\.app)$/.test(url.hostname)) throw new Error('Use a SafeGuard-RMS subdomain or Railway application domain')
      origin = url.origin
    }
    if (data.portalActive && !origin) throw new Error('A portal URL is required to enable routing')
    const db = await getPlatformDb().connect()
    try {
      await db.query('BEGIN')
      // Serialize domain edits and reject equivalent legacy hostname registrations.
      await db.query('LOCK TABLE platform_customer_domains IN SHARE ROW EXCLUSIVE MODE')
      const updated = await db.query('UPDATE platform_customers SET name=$2, status=$3, updated_at=now() WHERE id=$1 RETURNING id', [data.customerId, name, data.status])
      if (!updated.rowCount) throw new Error('Customer not found')
      if (origin) {
        const conflict = await db.query(`SELECT id FROM platform_customer_domains WHERE customer_id <> $1 AND lower(rtrim(regexp_replace(domain, '^https?://', '', 'i'), '/')) = $2`, [data.customerId, new URL(origin).hostname])
        if (conflict.rowCount) throw new Error('Portal is already registered to another customer')
        const existing = await db.query<{ id: string }>('SELECT id FROM platform_customer_domains WHERE customer_id=$1 AND is_primary=true', [data.customerId])
        if (existing.rows[0]) {
          await db.query('UPDATE platform_customer_domains SET domain=$2, is_active=$3 WHERE id=$1', [existing.rows[0].id, origin, data.portalActive === true])
        } else {
          await db.query('INSERT INTO platform_customer_domains (id, customer_id, domain, is_primary, is_active) VALUES ($1,$2,$3,true,$4)', [crypto.randomUUID(), data.customerId, origin, data.portalActive === true])
        }
      } else {
        await db.query('UPDATE platform_customer_domains SET is_active=false, is_primary=false WHERE customer_id=$1 AND is_primary=true', [data.customerId])
      }
      await db.query('COMMIT')
      return { saved: true }
    } catch (error) {
      await db.query('ROLLBACK')
      throw error
    } finally { db.release() }
  })
