import { createServerFn } from '@tanstack/react-start'
import { customerSlug } from '@/lib/customer-hostname.server'
import { getPlatformDb } from '@/lib/platform-db.server'
import { requirePlatformSession } from '@/lib/platform-auth.server'
import { getPlatformRole } from '@/lib/platform-authorization.server'

async function requireCustomerRegistrar() {
  const session = await requirePlatformSession()
  const role = await getPlatformRole(session.user.id)
  if (role !== 'support' && role !== 'backend') throw new Error('Customer registration not authorized')
  return session
}

export const canRegisterCustomers = createServerFn({ method: 'GET' }).handler(async () => {
  try { await requireCustomerRegistrar(); return true } catch { return false }
})

export const registerPlatformCustomer = createServerFn({ method: 'POST' })
  .inputValidator((data: { customerCode: string; name: string; websiteSlug: string; resources?: boolean; personnel?: boolean }) => data)
  .handler(async ({ data }) => {
    const session = await requireCustomerRegistrar()
    const customerCode = data.customerCode.trim().toUpperCase()
    const name = data.name.trim()
    const websiteSlug = data.websiteSlug.trim().toLowerCase()
    if (!/^\d{6}$/.test(customerCode) || !name || name.length > 150 || websiteSlug.length < 3 || !customerSlug(`${websiteSlug}.safeguard-rms.com`)) {
      throw new Error('Enter a valid customer code, name, and website slug')
    }
    const db = await getPlatformDb().connect()
    try {
    await db.query('BEGIN')
    await db.query('LOCK TABLE platform_customer_domains IN SHARE ROW EXCLUSIVE MODE')
    const hostname = `${websiteSlug}.safeguard-rms.com`
    const conflict = await db.query(`SELECT 1 FROM platform_customer_domains WHERE lower(rtrim(regexp_replace(domain, '^https?://', '', 'i'), '/')) = $1`, [hostname])
    if (conflict.rowCount) throw new Error('Domain already registered')
    const result = await db.query<{ id: string }>(
      `INSERT INTO platform_customers (id, customer_code, name, website_slug, status, resources_enabled, personnel_enabled)
       VALUES ($1, $2, $3, $4, 'active', $5, $6) RETURNING id`,
      [crypto.randomUUID(), customerCode, name, websiteSlug, data.resources === true, data.personnel === true],
    )
    await db.query('INSERT INTO platform_customer_domains (id,customer_id,domain,is_primary,is_active) VALUES ($1,$2,$3,true,true)', [crypto.randomUUID(),result.rows[0].id,hostname])
    await db.query('INSERT INTO platform_customer_module_audit (id,customer_id,actor_id,previous_settings,new_settings) VALUES ($1,$2,$3,$4,$5)', [crypto.randomUUID(),result.rows[0].id,session.user.id,JSON.stringify({}),JSON.stringify({resources:data.resources===true,personnel:data.personnel===true})])
    await db.query('COMMIT')
    return { id: result.rows[0].id, status: 'active' as const }
    } catch (error) { await db.query('ROLLBACK'); throw error } finally { db.release() }
  })
