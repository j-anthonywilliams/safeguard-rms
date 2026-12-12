import { getPlatformSession } from './platform-auth.server'
import { requireCustomerAccess } from './platform-authorization.server'
import { getCustomerContext } from './customer-context.server'
import { getPlatformDb } from './platform-db.server'
import { getDb } from './db.server'
export async function getSession() {
 const session=await getPlatformSession(); if(!session)return null
 const customer=await getCustomerContext()
 const access=await requireCustomerAccess(session.user.id,customer.id)
 const mapping=await getPlatformDb().query('SELECT customer_user_id FROM platform_customer_user_mappings WHERE platform_user_id=$1 AND customer_id=$2 AND status=\'active\'',[session.user.id,customer.id])
 const id=mapping.rows[0]?.customer_user_id
 if(!id)throw new Error('Customer identity mapping required')
 const local=await (await getDb()).query('SELECT id,email,display_name FROM users WHERE id=$1 AND coalesce(is_archived,0)=0',[id])
 if(!local.rowCount)throw new Error('Customer account unavailable')
 return {...session,user:{...session.user,id,email:local.rows[0].email,name:local.rows[0].display_name||session.user.name},customerRole:access.platformRole==='backend'?'backend' as const:access.customerRole}
}
