import { Pool } from 'pg'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const execute = process.argv.includes('--execute')
const platformUrl = process.env.PLATFORM_DATABASE_URL
const adminUrl = process.env.PROVISIONING_DATABASE_URL
if (!platformUrl || !adminUrl) throw new Error('Set PLATFORM_DATABASE_URL and PROVISIONING_DATABASE_URL in the trusted worker environment')
const platform = new Pool({connectionString:platformUrl,max:1})
const files = ['025_equipment_inventory.sql']
try {
 const {rows} = await platform.query(`SELECT c.id,c.customer_code,d.database_name,d.database_role FROM platform_customers c JOIN platform_customer_databases d ON d.customer_id=c.id WHERE d.status='ready' ORDER BY c.customer_code`)
 if (!rows.length) throw new Error('No ready customer databases found')
 for (const row of rows) {
  let pool, client
  try {
   const code=row.customer_code
   if (!/^\d{6}$/.test(code) || row.database_name!==`customer_${code}` || row.database_role!==`sg_customer_${code}`) throw new Error('Registry identity mismatch')
   const url=new URL(adminUrl); url.pathname=`/${row.database_name}`
   pool=new Pool({connectionString:url.href,max:1}); client=await pool.connect()
   const identity=await client.query('SELECT id,customer_code FROM public.customer_settings')
   if(identity.rows.length!==1 || identity.rows[0].id!==row.id || identity.rows[0].customer_code!==code) throw new Error('Customer identity mismatch')
   console.log(`${row.database_name}: ${execute?'applying':'plan'} ${files.join(', ')}`)
   if(!execute) continue
   await client.query('BEGIN')
   await client.query("SET LOCAL search_path TO public; SET LOCAL lock_timeout TO '15s'")
   await client.query("SELECT pg_advisory_xact_lock(hashtext('sg-customer-schema'))")
   await client.query('CREATE TABLE IF NOT EXISTS public.sg_schema_migrations (filename text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())')
   for(const file of files){
    const sql=await readFile(new URL('../database/migrations/'+file,import.meta.url),'utf8')
    const checksum=createHash('sha256').update(sql).digest('hex')
    const prior=await client.query('SELECT checksum FROM public.sg_schema_migrations WHERE filename=$1',[file])
    if(prior.rowCount && prior.rows[0].checksum!==checksum) throw new Error('Migration checksum mismatch')
    if(!prior.rowCount){
     await client.query(sql.replace(/^\s*BEGIN;\s*/i,'').replace(/COMMIT;\s*$/i,''))
     await client.query('INSERT INTO public.sg_schema_migrations(filename,checksum) VALUES($1,$2)',[file,checksum])
    }
   }
   await client.query(`GRANT SELECT,INSERT,UPDATE,DELETE ON public.equipment_requests,public.equipment_inventory_audit TO ${row.database_role}`)
   await client.query('SELECT asset_number,category,condition_note FROM public.equipment LIMIT 0')
   await client.query('COMMIT'); console.log(`${row.database_name}: complete`)
  } catch(e){if(client) await client.query('ROLLBACK').catch(()=>{}); console.error(`${row.database_name}: failed (${e.code||e.message})`); process.exitCode=1}
  finally{client?.release(); await pool?.end()}
 }
} finally {await platform.end()}
