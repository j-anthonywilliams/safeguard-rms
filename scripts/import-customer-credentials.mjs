import { Pool } from 'pg'
import { randomBytes, createCipheriv } from 'node:crypto'
import { readFile } from 'node:fs/promises'
const key = process.env.CUSTOMER_DB_ENCRYPTION_KEY || ''
if (!/^[a-f0-9]{64}$/i.test(key) || !process.env.PLATFORM_DATABASE_URL || !process.env.PROVISIONING_DATABASE_URL) throw new Error('Missing configuration')
const platform = new Pool({connectionString:process.env.PLATFORM_DATABASE_URL})
try {
  await platform.query(await readFile(new URL('../database/platform/migrations/009_customer_credentials.sql',import.meta.url),'utf8'))
  for (const code of ['260001','260002']) {
    const password = process.env[`CUSTOMER_${code}_DB_PASSWORD`]
    if (!password) throw new Error('Missing existing password')
    const {rows} = await platform.query(`SELECT c.id,d.database_name,d.database_role FROM platform_customers c JOIN platform_customer_databases d ON d.customer_id=c.id WHERE c.customer_code=$1 AND c.status='active' AND d.status='ready'`,[code])
    const row = rows[0]
    if (rows.length!==1 || row.database_name!==`customer_${code}` || row.database_role!==`sg_customer_${code}`) throw new Error('Registry mismatch')
    const url = new URL(process.env.PROVISIONING_DATABASE_URL); url.pathname='/'+row.database_name; url.username=row.database_role; url.password=password
    const runtime = new Pool({connectionString:url.href})
    try { const check=await runtime.query('SELECT id,customer_code FROM public.customer_settings'); if(check.rows.length!==1 || check.rows[0].id!==row.id || check.rows[0].customer_code!==code) throw new Error('Identity mismatch') } finally { await runtime.end() }
    const iv=randomBytes(12); const cipher=createCipheriv('aes-256-gcm',Buffer.from(key,'hex'),iv); cipher.setAAD(Buffer.from(`${row.id}:${row.database_role}`)); const ciphertext=Buffer.concat([cipher.update(password,'utf8'),cipher.final()]); const envelope=['v1',iv.toString('hex'),cipher.getAuthTag().toString('hex'),ciphertext.toString('hex')].join(':')
    await platform.query('UPDATE platform_customer_databases SET encrypted_password=$1,updated_at=now() WHERE customer_id=$2 AND status=\'ready\'',[envelope,row.id]); console.log(`Imported ${code}`)
  }
} catch (error) {
    console.error('Credential import failed')
    console.error('Error type:', error.name)
    console.error('Error code:', error.code || 'Unknown')
    console.error('Error message:', error.message)
    process.exitCode = 1
  } finally {
    await platform.end()
  }
