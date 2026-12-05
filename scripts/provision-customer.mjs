import { randomBytes, createCipheriv } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { Pool } from 'pg'

const args = process.argv.slice(2)
const code = args[0]
const execute = args.includes('--execute')
if (!/^\d{6}$/.test(code ?? '') || args.some((a,i) => i > 0 && a !== '--execute')) {
  throw new Error('Usage: node scripts/provision-customer.mjs 260001 [--execute]')
}
const platformUrl = process.env.PLATFORM_DATABASE_URL
const adminUrl = process.env.PROVISIONING_DATABASE_URL
const password = process.env.PROVISIONING_CUSTOMER_PASSWORD || randomBytes(32).toString('hex')
const key = process.env.CUSTOMER_DB_ENCRYPTION_KEY || ''
function encrypt(password, id, role) {
  if (!/^[a-f0-9]{64}$/i.test(key)) throw new Error('Encryption key required')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', Buffer.from(key,'hex'), iv)
  cipher.setAAD(Buffer.from(`${id}:${role}`))
  const ciphertext = Buffer.concat([cipher.update(password,'utf8'),cipher.final()])
  return ['v1',iv.toString('hex'),cipher.getAuthTag().toString('hex'),ciphertext.toString('hex')].join(':')
}
if (!platformUrl || !adminUrl) throw new Error('Set PLATFORM_DATABASE_URL and PROVISIONING_DATABASE_URL')
if (execute && !/^[a-f0-9]{64}$/i.test(key)) throw new Error('Encryption key required')
if (execute && (!password || password.length < 32 || process.env.PROVISIONING_CONFIRM !== code)) {
  throw new Error('Set a unique password of at least 32 characters and PROVISIONING_CONFIRM to the customer code')
}
const dbName = `customer_${code}`
const role = `sg_customer_${code}`
const platform = new Pool({connectionString: platformUrl, max: 1})
const admin = new Pool({connectionString: adminUrl, max: 1})
let target, runtime, lock, registered = false
const sql = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8')
try {
  lock = await platform.connect()
  await lock.query('SELECT pg_advisory_lock(hashtext($1))', [`sg-provision:${code}`])
  const {rows} = await lock.query('SELECT id, customer_code, name, website_slug FROM public.platform_customers WHERE customer_code=$1 AND status=\'active\'', [code])
  if (rows.length !== 1) throw new Error('Exactly one active customer is required')
  const customer = rows[0]
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(customer.website_slug) || ['www','login','platform','admin','support'].includes(customer.website_slug)) throw new Error('Invalid customer slug')
  const existing = await admin.query('SELECT 1 FROM pg_database WHERE datname=$1 UNION ALL SELECT 1 FROM pg_roles WHERE rolname=$2', [dbName, role])
  if (existing.rowCount) throw new Error('Database or role already exists; refusing to overwrite or adopt it')
  const registry = await lock.query("SELECT to_regclass('public.platform_customer_databases') AS registry")
  if (registry.rows[0].registry) {
    const prior = await lock.query('SELECT 1 FROM public.platform_customer_databases WHERE customer_id=$1', [customer.id])
    if (prior.rowCount) throw new Error('Provisioning record already exists; manual review required')
  }
  console.log(`PLAN ${code}: ${dbName}, ${role}, ${customer.website_slug}.safeguard-rms.com`)
  if (execute) {
    await lock.query(await sql('database/platform/migrations/008_customer_database_registry.sql'))
    await lock.query(await sql('database/platform/migrations/009_customer_credentials.sql'))
    await lock.query("INSERT INTO public.platform_customer_databases(customer_id,database_name,database_role,status,encrypted_password) VALUES($1,$2,$3,'provisioning',$4)", [customer.id,dbName,role,encrypt(password,customer.id,role)])
    registered = true
    // Identifiers are derived exclusively from a validated six-digit code.
    // PostgreSQL quotes the password server-side; never print the statement.
    const quoted = await admin.query('SELECT quote_literal($1) AS literal', [password])
    await admin.query(`CREATE ROLE ${role} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD ${quoted.rows[0].literal}`)
    await admin.query(`CREATE DATABASE ${dbName} TEMPLATE template0`)
    await admin.query(`REVOKE ALL ON DATABASE ${dbName} FROM PUBLIC`)
    await admin.query(`GRANT CONNECT ON DATABASE ${dbName} TO ${role}`)
    const url = new URL(adminUrl); url.pathname = `/${dbName}`
    target = new Pool({connectionString:url.href,max:1})
    const client = await target.connect()
    try {
      await client.query('BEGIN')
      await client.query('REVOKE CREATE ON SCHEMA public FROM PUBLIC')
      await client.query(await sql('database/provisioning/customer-baseline.sql'))
      for (const migration of ['023_communications_center.sql','024_workflow_notifications.sql']) {
        const text = await sql(`database/migrations/${migration}`)
        await client.query(text.replace(/^BEGIN;\s*$/m,'').replace(/^COMMIT;\s*$/m,''))
      }
      await client.query('INSERT INTO public.customer_settings(id,customer_code,name,website_slug,status) VALUES($1,$2,$3,$4,\'active\')',[customer.id,code,customer.name,customer.website_slug])
      await client.query(`GRANT USAGE ON SCHEMA public TO ${role}`)
      await client.query(`GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO ${role}`)
      await client.query(`REVOKE INSERT,UPDATE,DELETE ON public.customer_settings FROM ${role}`)
      await client.query(`GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO ${role}`)
      await client.query('COMMIT')
    } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
    url.username=role; url.password=password
    runtime = new Pool({connectionString:url.href,max:1})
    const check = await runtime.query('SELECT id,customer_code FROM public.customer_settings')
    const tables = await runtime.query("SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'")
    if (check.rows.length !== 1 || check.rows[0].id !== customer.id || check.rows[0].customer_code !== code || tables.rows[0].count !== 48) throw new Error('Database identity or schema verification failed')
    await lock.query("UPDATE public.platform_customer_databases SET status='ready',updated_at=now() WHERE customer_id=$1",[customer.id])
    console.log('Database verified. Application routing is not enabled by this script.')
  } else console.log('Dry run only; no changes made.')
} catch (error) {
  if (registered) await lock.query("UPDATE public.platform_customer_databases SET status='failed',updated_at=now() WHERE database_name=$1",[dbName]).catch(()=>{})
  // Avoid printing connection strings or SQL containing credentials.
  console.error('Provisioning stopped. Review database state before retrying.', error.code ?? 'validation/error')
  process.exitCode=1
} finally {
  if (lock) { await lock.query('SELECT pg_advisory_unlock(hashtext($1))',[`sg-provision:${code}`]).catch(()=>{}); lock.release() }
  await Promise.all([platform,admin,target,runtime].filter(Boolean).map(p=>p.end()))
}
