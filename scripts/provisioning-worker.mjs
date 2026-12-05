import { Pool } from 'pg'
import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
if (!process.env.PLATFORM_DATABASE_URL || !process.env.PROVISIONING_DATABASE_URL || !/^[a-f0-9]{64}$/i.test(process.env.CUSTOMER_DB_ENCRYPTION_KEY || '')) throw new Error('Worker configuration missing')
const pool = new Pool({connectionString:process.env.PLATFORM_DATABASE_URL,max:1})
for (const file of ['008_customer_database_registry.sql','009_customer_credentials.sql']) await pool.query(await readFile(new URL('../database/platform/migrations/'+file,import.meta.url),'utf8'))
for (;;) {
  try {
    const {rows} = await pool.query(`SELECT c.customer_code FROM platform_customers c WHERE c.status='active' AND c.customer_code ~ '^[0-9]{6}$' AND NOT EXISTS (SELECT 1 FROM platform_customer_databases d WHERE d.customer_id=c.id) ORDER BY c.created_at LIMIT 1`)
    if (rows.length) {
      const code = rows[0].customer_code
      await new Promise((resolve,reject)=>{
        const env = {...process.env,PROVISIONING_CONFIRM:code}; delete env.PROVISIONING_CUSTOMER_PASSWORD
        const child = spawn(process.execPath,['scripts/provision-customer.mjs',code,'--execute'],{env,stdio:'inherit'})
        child.once('error',reject); child.once('exit',resolve)
      })
    }
  } catch { console.error('Provisioning worker iteration failed') }
  await new Promise(resolve=>setTimeout(resolve,30000))
}
