import { createServerFn } from '@tanstack/react-start'
import { getPlatformDb } from './platform-db.server'
import { requireGlobalPlatformIdentity } from './platform-global-identity.server'
import { getPlatformAuth } from './platform-auth.server'
export interface PlatformDirectoryUser { id:string; email:string; name:string; role:'support'|'backend'; disabled:boolean }
export const listPlatformUsers = createServerFn({method:'GET'}).handler(async()=>{
 await requireGlobalPlatformIdentity()
 return (await getPlatformDb().query<PlatformDirectoryUser>(`SELECT u.id,u.email,u.name, CASE WHEN bool_or(r.platform_role='support') THEN 'support' ELSE 'backend' END AS role, d.user_id IS NOT NULL AS disabled FROM "user" u JOIN platform_user_roles r ON r.user_id=u.id LEFT JOIN platform_disabled_users d ON d.user_id=u.id WHERE NOT coalesce(d.deleted,false) GROUP BY u.id,d.user_id ORDER BY u.email`)).rows
})
export const manageGlobalUser = createServerFn({method:'POST'}).inputValidator((d:{action:'create'|'update'|'disable'|'enable'|'delete'|'revoke'|'reset';id?:string;name?:string;email?:string;role?:'support'|'backend'})=>d).handler(async({data:d})=>{
 const actor=await requireGlobalPlatformIdentity()
 if(d.action!=='reset' && actor.role!=='backend') throw new Error('Backend authority required')
 const c=await getPlatformDb().connect(); let email=''; const id=d.action==='create'?crypto.randomUUID():d.id
 if(!id){c.release();throw new Error('User required')}
 try {
 await c.query('BEGIN'); await c.query('SELECT pg_advisory_xact_lock(741203)')
 const current=await c.query(`SELECT u.email FROM "user" u JOIN platform_user_roles r ON r.user_id=u.id LEFT JOIN platform_disabled_users x ON x.user_id=u.id WHERE u.id=$1 AND NOT coalesce(x.deleted,false)`,[id])
 if(d.action!=='create'&&!current.rowCount)throw new Error('Global user not found')
 if(id===actor.platformUserId && !['reset','revoke'].includes(d.action))throw new Error('Cannot modify your own global account')
 if(d.action==='create'||d.action==='update'){
 const name=d.name?.trim(), address=d.email?.trim().toLowerCase(); if(!name||!address||!/^\S+@\S+\.\S+$/.test(address)||!['backend','support'].includes(d.role||''))throw new Error('Invalid user details')
 if(d.action==='create') await c.query(`INSERT INTO "user" (id,name,email,"emailVerified") VALUES ($1,$2,$3,false)`,[id,name,address]);
 else {if(address!==current.rows[0].email)throw new Error('Email changes require verified identity migration'); await c.query('UPDATE "user" SET name=$2 WHERE id=$1',[id,name])}
 await c.query('DELETE FROM platform_user_roles WHERE user_id=$1',[id]);await c.query('INSERT INTO platform_user_roles(id,user_id,platform_role) VALUES($1,$2,$3)',[crypto.randomUUID(),id,d.role])
 } else if(d.action==='disable'||d.action==='delete') await c.query('INSERT INTO platform_disabled_users(user_id,deleted) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET deleted=excluded.deleted',[id,d.action==='delete'])
 else if(d.action==='enable') await c.query('DELETE FROM platform_disabled_users WHERE user_id=$1',[id])
 else if(d.action==='reset'){
 if((await c.query('SELECT 1 FROM platform_disabled_users WHERE user_id=$1',[id])).rowCount)throw new Error('Account disabled')
 if((await c.query("SELECT 1 FROM platform_global_user_audit WHERE target_id=$1 AND action='reset' AND created_at>now()-interval '5 minutes'",[id])).rowCount)throw new Error('Reset recently requested')
 email=current.rows[0].email
 } else if(d.action!=='revoke')throw new Error('Invalid action')
 if(['disable','delete','revoke','update'].includes(d.action))await c.query('DELETE FROM "session" WHERE "userId"=$1',[id])
 if(!(await c.query(`SELECT 1 FROM platform_user_roles r WHERE r.platform_role='backend' AND NOT EXISTS(SELECT 1 FROM platform_disabled_users d WHERE d.user_id=r.user_id) AND NOT EXISTS(SELECT 1 FROM platform_user_roles s WHERE s.user_id=r.user_id AND s.platform_role='support')`)).rowCount)throw new Error('At least one active Backend required')
 await c.query('INSERT INTO platform_global_user_audit(id,actor_id,target_id,action) VALUES($1,$2,$3,$4)',[crypto.randomUUID(),actor.platformUserId,id,d.action]);await c.query('COMMIT')
 }catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}
 if(email)await getPlatformAuth().api.requestPasswordReset({body:{email,redirectTo:'https://login.safeguard-rms.com/platform-login'}})
 return {ok:true}
})
