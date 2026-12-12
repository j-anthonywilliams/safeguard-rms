import { decryptCustomerPassword } from './customer-credentials.server'
import { Pool } from 'pg'
import { getRequestHostname } from './hostname.server'
import { resolveCustomerHostname } from './customer-hostname.server'
import { getPlatformDb } from './platform-db.server'

const pools = new Map<string, Pool>()

export async function getDb(): Promise<Pool> {
  const hostname = getRequestHostname()
  const customer = await resolveCustomerHostname(hostname)
  if (!customer?.provisioned || !/^\d{6}$/.test(customer.customerCode)) {
    throw new Error('Customer database unavailable')
  }
  return getRegisteredCustomerDb(customer)
}

// Server-only: callers must authorize the selected customer before calling.
export async function getRegisteredCustomerDb(customer: { id: string; customerCode: string }): Promise<Pool> {
  if (!/^\d{6}$/.test(customer.customerCode)) throw new Error("Invalid customer code")
  const code = customer.customerCode
  const registry = await getPlatformDb().query<{database_name: string; database_role: string; encrypted_password: string | null}>(
    `SELECT database_name, database_role, encrypted_password FROM platform_customer_databases
     WHERE customer_id = $1 AND status = 'ready'`, [customer.id])
  const entry = registry.rows[0]
  if (registry.rows.length !== 1 || entry.database_name !== `customer_${code}` || entry.database_role !== `sg_customer_${code}`) {
    throw new Error('Customer database registry mismatch')
  }
  const password = entry.encrypted_password ? decryptCustomerPassword(entry.encrypted_password, customer.id, entry.database_role) : undefined
  const host = process.env.CUSTOMER_DB_HOST || 'postgres.railway.internal'
  if (!password) throw new Error('Customer database credentials unavailable')
  const poolKey = `${customer.id}:${code}`
  let pool = pools.get(poolKey)
  if (!pool) {
    pool = new Pool({host, port: 5432, database: entry.database_name,
      user: entry.database_role, password, max: 5, idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000})
    pool.on('error', () => console.error('Customer database idle connection error'))
    pools.set(poolKey, pool)
  }
  const identity = await pool.query<{id: string; customer_code: string}>(
    "SELECT id, customer_code FROM public.customer_settings WHERE status = 'active' LIMIT 2")
  if (identity.rows.length !== 1 || identity.rows[0].id !== customer.id || identity.rows[0].customer_code !== code) {
    throw new Error('Customer database identity mismatch')
  }
  return pool
}
