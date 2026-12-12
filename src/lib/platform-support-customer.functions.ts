import { createServerFn } from '@tanstack/react-start'
import { requirePlatformSession } from './platform-auth.server'
import { getPlatformRole } from './platform-authorization.server'
import { getPlatformDb } from './platform-db.server'

/** Support-only directory metadata. Never reads a customer database. */
export const getSupportCustomerSummary = createServerFn({ method: 'POST' })
  .inputValidator((data: { customerId: string }) => data)
  .handler(async ({ data }) => {
    const session = await requirePlatformSession()
    const role = await getPlatformRole(session.user.id)
    if (role !== 'support') throw new Error('Support access required')
    if (!data.customerId || data.customerId.length > 128) throw new Error('Invalid customer')
    const result = await getPlatformDb().query<{
      id: string; name: string; customer_code: string; website_slug: string; status: string
    }>(`SELECT id, name, customer_code, website_slug, status
         FROM platform_customers WHERE id = $1 AND status = 'active' LIMIT 1`, [data.customerId])
    const customer = result.rows[0]
    if (!customer) throw new Error('Customer unavailable')
    return {
      customerId: customer.id,
      customerName: customer.name,
      customerCode: customer.customer_code,
      websiteSlug: customer.website_slug,
      status: customer.status,
    }
  })

import { getRegisteredCustomerDb } from './db.server'
import { requireGlobalPlatformIdentity } from './platform-global-identity.server'
import { getPlatformAuth } from './platform-auth.server'
import { randomUUID } from 'node:crypto'
import type { CustomerRole } from './platform-authorization.server'

const roles = ['user', 'investigator', 'supervisor', 'office_staff', 'admin']
async function authorizedDirectory(customerId: string) {
  const actor = await requireGlobalPlatformIdentity()
  const platform = getPlatformDb()
  const result = await platform.query<{id:string; customerCode:string}>(`SELECT id, customer_code AS "customerCode" FROM platform_customers WHERE id=$1 AND status='active'`, [customerId])
  if (!result.rows[0]) throw new Error('Customer unavailable')
  return {actor, platform, db: await getRegisteredCustomerDb(result.rows[0])}
}
export const listSupportCustomerUsers = createServerFn({method:'POST'}).inputValidator((d:{customerId:string})=>d).handler(async({data})=>{
  const {db}=await authorizedDirectory(data.customerId)
  return (await db.query<{id:string;email:string;name:string;phone:string|null;role:CustomerRole;archived:number}>(`SELECT u.id,u.email,u.display_name AS name,u.phone,r.role,u.is_archived AS archived FROM users u JOIN app_roles r ON r.user_id=u.id WHERE u.id NOT LIKE 'platform-backend:%' AND r.role IN ('user','investigator','supervisor','office_staff','admin') ORDER BY u.email`)).rows
})
export const manageSupportCustomerUser = createServerFn({method:'POST'}).inputValidator((d:{customerId:string;id:string;action:'update'|'disable'|'enable'|'reset'|'create';name?:string;email?:string;phone?:string;role?:CustomerRole})=>d).handler(async({data:d})=>{
  const {actor,platform,db}=await authorizedDirectory(d.customerId)
  if (!['update','disable','enable','reset','create'].includes(d.action)) throw new Error('Invalid action')
  if (['update','create'].includes(d.action) && (!d.name?.trim() || !roles.includes(d.role||''))) throw new Error('Invalid user settings')
  const p=await platform.connect(); const c=await db.connect()
  let resetEmail:string|undefined
  try {
    await p.query('BEGIN'); await c.query('BEGIN')
    await p.query('SELECT pg_advisory_xact_lock(hashtext($1))',[d.customerId])
    let id=d.id; let platformId:string
    if(d.action==='create') {
      const email=d.email?.trim().toLowerCase(); if(!email||!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Invalid email')
      // Do not silently attach an existing central identity by email.
      platformId=randomUUID(); id=randomUUID()
      await p.query(`INSERT INTO "user" (id,name,email,"emailVerified") VALUES ($1,$2,$3,false)`,[platformId,d.name,email])
      await c.query(`INSERT INTO users(id,email,display_name,phone,created_at,updated_at,last_sign_in) VALUES($1,$2,$3,$4,$5,$5,$5)`,[id,email,d.name,d.phone||null,new Date().toISOString()])
      await c.query(`INSERT INTO app_roles(id,user_id,role,created_at,updated_at) VALUES($1,$2,$3,$4,$4)`,[randomUUID(),id,d.role,new Date().toISOString()])
      await p.query(`INSERT INTO platform_customer_memberships(id,user_id,customer_id,customer_role) VALUES($1,$2,$3,$4)`,[randomUUID(),platformId,d.customerId,d.role])
      await p.query(`INSERT INTO platform_customer_user_mappings(id,platform_user_id,customer_id,customer_user_id,verified_by) VALUES($1,$2,$3,$4,$5)`,[randomUUID(),platformId,d.customerId,id,actor.platformUserId])
    } else {
      const target=await p.query<{platform_user_id:string;email:string}>(`SELECT m.platform_user_id,u.email FROM platform_customer_user_mappings m JOIN "user" u ON u.id=m.platform_user_id WHERE m.customer_id=$1 AND m.customer_user_id=$2 AND m.status='active' AND NOT EXISTS(SELECT 1 FROM platform_user_roles r WHERE r.user_id=u.id)`,[d.customerId,id])
      if(target.rows.length!==1 || id.startsWith('platform-backend:')) throw new Error('Mapped customer user required')
      platformId=target.rows[0].platform_user_id
      if(platformId===actor.platformUserId) throw new Error('Self modification denied')
      const local=await c.query(`SELECT u.id FROM users u JOIN app_roles r ON r.user_id=u.id WHERE u.id=$1 AND r.role IN ('user','investigator','supervisor','office_staff','admin')`,[id]); if(!local.rowCount) throw new Error('Customer user unavailable')
      if(d.action==='update') {
        await c.query('UPDATE users SET display_name=$2,phone=$3,updated_at=$4 WHERE id=$1',[id,d.name,d.phone||null,new Date().toISOString()])
        await c.query('UPDATE app_roles SET role=$2,updated_at=$3 WHERE user_id=$1',[id,d.role,new Date().toISOString()])
        await p.query('UPDATE platform_customer_memberships SET customer_role=$3,updated_at=now() WHERE customer_id=$1 AND user_id=$2',[d.customerId,platformId,d.role])
      } else if(d.action==='disable'||d.action==='enable') {
        await c.query('UPDATE users SET is_archived=$2,updated_at=$3 WHERE id=$1',[id,d.action==='disable'?1:0,new Date().toISOString()])
        await p.query('UPDATE platform_customer_memberships SET status=$3,updated_at=now() WHERE customer_id=$1 AND user_id=$2',[d.customerId,platformId,d.action==='disable'?'suspended':'active'])
      } else {
        if((await p.query('SELECT 1 FROM platform_disabled_users WHERE user_id=$1',[platformId])).rowCount) throw new Error('Account disabled')
        if((await p.query("SELECT 1 FROM platform_global_user_audit WHERE target_id=$1 AND action LIKE 'customer-reset:%' AND created_at>now()-interval '5 minutes'",[platformId])).rowCount) throw new Error('Reset recently requested')
        resetEmail=target.rows[0].email
      }
    }
    await p.query('INSERT INTO platform_global_user_audit(id,actor_id,target_id,action) VALUES($1,$2,$3,$4)',[randomUUID(),actor.platformUserId,platformId,`customer-${d.action}:${d.customerId}`])
    await c.query('COMMIT'); await p.query('COMMIT')
  } catch(e) {await c.query('ROLLBACK');await p.query('ROLLBACK');throw e} finally {c.release();p.release()}
  if(resetEmail) await getPlatformAuth().api.requestPasswordReset({body:{email:resetEmail,redirectTo:'https://login.safeguard-rms.com/platform-login'}})
  return {ok:true}
})
