import { getPlatformSession } from './platform-auth.server'
import { requireCustomerAccess } from './platform-authorization.server'
import { getCustomerContext } from './customer-context.server'
import { getPlatformDb } from './platform-db.server'
import { getDb } from './db.server'
import { createHash } from 'node:crypto'

export async function getSession() {
  const session = await getPlatformSession()
  if (!session) return null
  const customer = await getCustomerContext()
  const access = await requireCustomerAccess(session.user.id, customer.id)
  const db = await getDb()
  if (access.platformRole === 'backend') {
    // Stable audit principal, not a customer login or membership. No local role grant.
    const hash = createHash('sha256').update(session.user.id).digest('hex')
    const id = `platform-backend:${hash}`
    const email = `${hash}@platform-actor.invalid`
    const now = new Date().toISOString()
    const result = await db.query(`INSERT INTO users (id,email,display_name,created_at,updated_at,last_sign_in,metadata)
      VALUES ($1,$2,$3,$4,$4,$4,$5)
      ON CONFLICT (id) DO UPDATE SET display_name=EXCLUDED.display_name,updated_at=EXCLUDED.updated_at,last_sign_in=EXCLUDED.last_sign_in
      WHERE users.email=EXCLUDED.email AND users.metadata=EXCLUDED.metadata AND users.is_archived=0
      RETURNING id`, [id,email,session.user.name,now,JSON.stringify({platformActor:session.user.id})])
    if (!result.rowCount) throw new Error('Platform audit identity unavailable')
    return {...session,user:{...session.user,id},customerRole:'backend' as const}
  }
  const mapping = await getPlatformDb().query("SELECT customer_user_id FROM platform_customer_user_mappings WHERE platform_user_id=$1 AND customer_id=$2 AND status='active'",[session.user.id,customer.id])
  const id = mapping.rows[0]?.customer_user_id
  if (!id || id.startsWith('platform-backend:')) throw new Error('Customer identity mapping required')
  const local = await db.query('SELECT u.id,u.email,u.display_name FROM users u JOIN app_roles r ON r.user_id=u.id WHERE u.id=$1 AND coalesce(u.is_archived,0)=0 AND r.role=$2',[id,access.customerRole])
  if (!local.rowCount) throw new Error('Customer account unavailable')
  return {...session,user:{...session.user,id,email:local.rows[0].email,name:local.rows[0].display_name||session.user.name},customerRole:access.customerRole}
}
