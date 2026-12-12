import { PlatformAccountMenu } from '@/components/PlatformAccountMenu'
import { getPlatformNavigationRole } from '@/lib/platform-navigation.functions'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { getSupportCustomerSummary, listSupportCustomerUsers, manageSupportCustomerUser } from '@/lib/platform-support-customer.functions'

type Summary = Awaited<ReturnType<typeof getSupportCustomerSummary>>
export const Route = createFileRoute('/platform-support-customer')({ component: SupportCustomer })
function SupportCustomer() {
  const [role, setRole] = useState<string | null>(null)
  useEffect(() => { void getPlatformNavigationRole().then(r => setRole(r.role)).catch(() => setRole(null)) }, [])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('customerId')
    if (!id) { setError('Customer ID missing'); return }
    void getSupportCustomerSummary({ data: { customerId: id } })
      .then(setSummary).catch(() => setError('Customer unavailable or access denied'))
  }, [])
  return <main className="mx-auto max-w-2xl space-y-5 p-8">
    <Link to="/platform-customers" className="underline">Return to Customer Management</Link>
    {role && <PlatformAccountMenu role={role}/>}
    <h1 className="text-2xl font-semibold">Support customer overview</h1>
    {error && <p role="alert">{error}</p>}
    {!error && !summary && <p>Loading...</p>}
    {summary && <section className="rounded border p-5 space-y-2">
      <h2 className="text-xl font-semibold">{summary.customerName}</h2>
      <p>Customer code: {summary.customerCode}</p>
      <p>Portal identifier: {summary.websiteSlug}</p>
      <p>Status: {summary.status}</p>
      <CustomerUsers customerId={summary.customerId} />
      <p className="text-sm">Operational records and customer modules are not available to Support.</p>
    </section>}
  </main>
}

const customerRoles = ['user','investigator','supervisor','office_staff','admin'] as const
type Row = Awaited<ReturnType<typeof listSupportCustomerUsers>>[number]
function CustomerUsers({customerId}:{customerId:string}) {
  const [rows,setRows]=useState<Row[]>([])
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [name,setName]=useState('')
  const [email,setEmail]=useState('')
  const [role,setRole]=useState<Row['role']>('user')
  const load=()=>listSupportCustomerUsers({data:{customerId}}).then(setRows)
  useEffect(()=>{void load().catch(e=>setError(String(e)))},[customerId])
  async function act(action:'create'|'update'|'disable'|'enable'|'reset', row?:Row) {
    setBusy(true);setError('')
    try {await manageSupportCustomerUser({data:{customerId,id:row?.id||'',action,name:row?.name||name,email,phone:row?.phone||'',role:row?.role||role}});await load();if(action==='create'){setName('');setEmail('')}if(action==='reset')setError('Password reset requested')}
    catch(e){setError(String(e))}finally{setBusy(false)}
  }
  const edit=(id:string, change:Partial<Row>)=>setRows(old=>old.map(r=>r.id===id?{...r,...change}:r))
  return <section className="space-y-3 border-t pt-4"><h3 className="font-semibold">Customer User Management</h3>
    {error&&<p role="status">{error}</p>}
    <form className="space-y-2" onSubmit={e=>{e.preventDefault();void act('create')}}>
      <input className="border p-2" required placeholder="Name" value={name} onChange={e=>setName(e.target.value)}/>
      <input className="border p-2" required type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)}/>
      <select value={role} onChange={e=>setRole(e.target.value as Row['role'])}>{customerRoles.map(r=><option key={r}>{r}</option>)}</select>
      <button disabled={busy} className="border p-2">Create user</button>
    </form>
    {rows.map(r=><div key={r.id} className="space-y-2 rounded border p-3"><p>{r.email} · {r.archived?'Disabled':'Active'}</p>
      <input aria-label="Name" className="border p-2" value={r.name||''} onChange={e=>edit(r.id,{name:e.target.value})}/>
      <input aria-label="Phone" className="border p-2" value={r.phone||''} onChange={e=>edit(r.id,{phone:e.target.value})}/>
      <select aria-label="Access level" value={r.role} onChange={e=>edit(r.id,{role:e.target.value as Row['role']})}>{customerRoles.map(v=><option key={v}>{v}</option>)}</select>
      <div className="flex gap-2"><button disabled={busy} onClick={()=>void act('update',r)}>Save</button><button disabled={busy} onClick={()=>void act(r.archived?'enable':'disable',r)}>{r.archived?'Enable':'Disable'}</button><button disabled={busy||!!r.archived} onClick={()=>{if(confirm('Send password reset?'))void act('reset',r)}}>Send password reset</button></div>
    </div>)}
  </section>
}
