import { useEffect,useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { getCustomerEdit,saveCustomerEdit } from '@/lib/platform-customer-edit.functions'
import { PlatformAccountMenu } from '@/components/PlatformAccountMenu'
export const Route = createFileRoute('/platform-edit-customer')({component:EditCustomer})
function EditCustomer(){
 const [edit,setEdit]=useState<Awaited<ReturnType<typeof getCustomerEdit>>|null>(null)
 const [editBusy,setEditBusy]=useState(false)
 const [editMessage,setEditMessage]=useState('')
 useEffect(()=>{const customerId=new URLSearchParams(window.location.search).get('customerId'); if(!customerId){setEditMessage('Customer ID missing');return} void getCustomerEdit({data:{customerId}}).then(setEdit).catch(e=>setEditMessage(String(e)))},[])
 return <main className="mx-auto max-w-3xl p-8 space-y-4"><a href="/platform-customers">Return to Platform Customers</a>{edit&&<PlatformAccountMenu role={edit.role}/>}<h1 className="text-2xl font-semibold">Edit Customer</h1>{!edit&&<p>{editMessage||'Loading...'}</p>}        {edit && (
          <form className="grid gap-3 rounded-lg border p-5" onSubmit={async event => {
            event.preventDefault(); setEditBusy(true); setEditMessage('')
            try {
              await saveCustomerEdit({ data: { customerId:edit.customerId, name:edit.name,status:edit.status,portalUrl:edit.portalUrl,portalActive:edit.portalActive,resources:edit.resources,personnel:edit.personnel } })
              setEditMessage('Customer configuration saved.')
            } catch (err) { setEditMessage(err instanceof Error ? err.message : 'Save failed') }
            finally { setEditBusy(false) }
          }}>
            <h2 className="font-semibold">Edit Customer — {edit.customerCode}</h2>
            <fieldset disabled={edit.role !== 'backend' || editBusy} className="grid gap-3"><label>Customer name<input required className="block w-full rounded border bg-background p-2" value={edit.name} onChange={e => setEdit({...edit, name:e.target.value})}/></label>
            <label>Status<select className="block w-full rounded border bg-background p-2" value={edit.status} onChange={e => setEdit({...edit,status:e.target.value})}><option value="active">Active</option><option value="inactive">Inactive</option><option value="suspended">Suspended</option></select></label>
            <label>Customer portal URL<input className="block w-full rounded border bg-background p-2" placeholder="https://dev001.safeguard-rms.com" value={edit.portalUrl} onChange={e => setEdit({...edit,portalUrl:e.target.value,portalActive:false})}/></label>
            <p className="text-sm text-muted-foreground">Leave blank if not provisioned. Saving does not deploy a portal or configure DNS. Enable routing only after verifying the deployment belongs to this customer.</p>
            <label><input type="checkbox" checked={edit.portalActive} onChange={e => setEdit({...edit,portalActive:e.target.checked})}/> Enable portal routing</label>
            </fieldset><h3 className="font-semibold">Optional modules</h3><p>Disabling a module preserves its records.</p>{(['resources','personnel'] as const).map(key => <label key={key} className="flex items-center justify-between rounded border p-3"><span>{key === 'resources' ? 'Resources — Equipment, Evidence, Property' : 'Personnel — Recruitment, Onboarding, Training, Administrative Reporting'}</span><button type="button" role="switch" aria-checked={edit[key]} aria-label={key} disabled={editBusy} onClick={()=>setEdit({...edit,[key]:!edit[key]})} className={`w-12 rounded-full p-1 ${edit[key]?'bg-green-600':'bg-gray-400'}`}><span className={`block size-5 rounded-full bg-white ${edit[key]?'ml-auto':''}`}/></button></label>)}{editMessage && <p role="alert" className="text-destructive">{editMessage}</p>}
            <div className="flex gap-2"><button disabled={editBusy} className="rounded bg-primary px-4 py-2 text-primary-foreground">Save Customer</button><button type="button" disabled={editBusy} onClick={() => window.location.assign('/platform-customers')} className="rounded border px-4 py-2">Cancel</button></div>
          </form>
        )}
</main>
}
