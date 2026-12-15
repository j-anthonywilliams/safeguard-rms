import { requireRole } from './authorization.server'
import { getCustomerContext } from './customer-context.server'
import { getPlatformDb } from './platform-db.server'
export async function resourcesEnabled(customerId:string) {
 const result = await getPlatformDb().query<{enabled:boolean}>(`SELECT COALESCE((to_jsonb(c)->>'resources_enabled')::boolean,true) AS enabled FROM platform_customers c WHERE id=$1 AND status='active'`,[customerId])
 return result.rows[0]?.enabled === true
}
export async function equipmentAccess(personal = false) {
 const user = await requireRole(personal ? ['backend','admin','supervisor','user'] : ['backend','admin','supervisor'])
 const customer = await getCustomerContext()
 if (!await resourcesEnabled(customer.id)) throw new Error('Resources module unavailable')
 return {user,customer}
}
