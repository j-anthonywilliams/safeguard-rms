import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { equipmentCapabilities, listInventory, saveInventory, retireInventory, type InventoryItem, type InventoryInput } from '@/lib/equipment-inventory.functions'
import { EquipmentRequests } from '@/components/EquipmentRequests'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { transactEquipment, listEquipmentTransactions, listEquipmentEmployees } from '@/lib/equipment-transactions.functions'

export const Route = createFileRoute('/app/equipment')({ component: DirectoryPage })

type Row = InventoryItem
const empty:InventoryInput={name:'',serialNumber:'',assetNumber:'',category:'',conditionNote:''}
const columns=['name','serialNumber','assetNumber','category','conditionNote'] as const
function csv(text:string){const rows:string[][]=[];let row:string[]=[],field='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(!quoted&&c===','){row.push(field);field=''}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&text[i+1]==='\n')i++;row.push(field);rows.push(row);row=[];field=''}else field+=c}if(quoted)throw new Error('Unclosed CSV quote');if(field||row.length){row.push(field);rows.push(row)}return rows}
function download(rows:string[][],name:string){const text=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/^[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([text],{type:'text/csv'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
function DirectoryPage() {
  const [caps,setCaps]=useState({personal:false,desk:false,manage:false})
  useEffect(()=>{equipmentCapabilities().then(setCaps)},[])
  const [edit,setEdit]=useState<InventoryInput|null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [action,setAction]=useState<'issue'|'return'>('issue')
  const [equipmentId,setEquipmentId]=useState('')
  const [employeeId,setEmployeeId]=useState('')
  const [note,setNote]=useState('')
  const [showTransaction,setShowTransaction]=useState(false)
  const [busy,setBusy]=useState(false)
  const [employees,setEmployees]=useState<Awaited<ReturnType<typeof listEquipmentEmployees>>>([])
  const [history,setHistory]=useState<Awaited<ReturnType<typeof listEquipmentTransactions>>>([])
  const reload=async()=>{setRows(await listInventory());setHistory(await listEquipmentTransactions());setEmployees(await listEquipmentEmployees())}
  useEffect(() => {
    let active = true
    Promise.all([listInventory(),listEquipmentTransactions(),listEquipmentEmployees()]).then(([data,transactions,people]) => { if (active){setRows(data);setHistory(transactions);setEmployees(people)} }).catch(err => {
      if (active) setError(err instanceof Error ? err.message : 'Unable to load records')
    })
    return () => { active = false }
  }, [])
  if(!caps.desk)return <main className="p-6">{error||'Equipment Desk unavailable'}</main>
  return <main className="mx-auto max-w-7xl space-y-5 p-6">
    <div className="flex items-center justify-between gap-3"><h1 className="text-2xl font-semibold">Equipment Desk</h1><Button onClick={()=>setShowTransaction(v=>!v)}>Issue / Return Equipment</Button></div>
    <div className="flex flex-wrap gap-2"><Button onClick={()=>setEdit({...empty})}>Add Equipment</Button><Button onClick={()=>download([Array.from(columns)],'equipment-template.csv')}>Download CSV Template</Button><Button onClick={()=>download([Array.from(columns),...rows.map(r=>columns.map(k=>r[k]))],'equipment-inventory.csv')}>Export CSV</Button>{caps.manage&&<label className="border rounded p-2">Import CSV<input type="file" accept=".csv" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{const [header,...records]=csv((await f.text()).replace(/^\uFEFF/,''));if(!header||columns.some(k=>!header.includes(k)))throw new Error('Use the inventory template');const data=records.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(columns.map(k=>[k,r[header.indexOf(k)]||''])) ) as InventoryInput[];if(window.confirm(`Import ${data.length} equipment records?`)){await saveInventory({data:{rows:data,importing:true}});await reload()}}catch(e){setError(String(e))}}}/></label>}</div>
    {edit&&<form className="grid gap-2 sm:grid-cols-3" onSubmit={async e=>{e.preventDefault();try{await saveInventory({data:{rows:[edit]}});setEdit(null);await reload()}catch(e){setError(String(e))}}}>{columns.map(k=><label key={k}>{k}<Input required={k==='name'||k==='serialNumber'} value={edit[k]} onChange={e=>setEdit({...edit,[k]:e.target.value})}/></label>)}<Button>Save</Button><Button type="button" onClick={()=>setEdit(null)}>Cancel</Button></form>}
    {showTransaction&&<Card><CardHeader><CardTitle>Equipment Transaction</CardTitle></CardHeader><CardContent className="space-y-3"><select className="w-full rounded border bg-background p-2" value={action} onChange={e=>{setAction(e.target.value as 'issue'|'return');setEquipmentId('')}}><option value="issue">Issue</option><option value="return">Return</option></select><select aria-label="Equipment" className="w-full rounded border bg-background p-2" value={equipmentId} onChange={e=>setEquipmentId(e.target.value)}><option value="">Select equipment</option>{rows.filter(r=>action==='issue'?r.status==='Available':r.status==='Issued').map(r=><option key={r.id} value={r.id}>{r.name} · {r.serialNumber}</option>)}</select>{action==='issue'&&<select aria-label="Employee" className="w-full rounded border bg-background p-2" value={employeeId} onChange={e=>setEmployeeId(e.target.value)}><option value="">Select employee</option>{employees.map(e=><option key={e.id} value={e.id}>{e.displayName||e.email} ({e.email})</option>)}</select>}<Input placeholder="Condition / transaction notes" value={note} onChange={e=>setNote(e.target.value)}/><Button disabled={busy||!equipmentId||(action==='issue'&&!employeeId.trim())} onClick={async()=>{setBusy(true);try{await transactEquipment({data:{equipmentId,action,employeeId,conditionNote:note}});await reload();setEquipmentId('');setEmployeeId('');setNote('');setShowTransaction(false);setError('')}catch(e){setError(e instanceof Error?e.message:String(e))}finally{setBusy(false)}}}>Confirm {action==='issue'?'Issue':'Return'}</Button></CardContent></Card>}

    {error && <p role="alert" className="text-destructive">{error}</p>}
    <Card><CardHeader><CardTitle>Records ({rows.length})</CardTitle></CardHeader><CardContent className="space-y-3">
      <Input aria-label="Search records" placeholder="Search records" value={search} onChange={e => setSearch(e.target.value)} />
      <div className="overflow-x-auto rounded-md border"><table className="w-full min-w-[680px] text-sm"><thead className="bg-muted/50"><tr><th className="px-3 py-2 text-left font-medium" scope="col">Equipment</th><th className="px-3 py-2 text-left font-medium" scope="col">Serial Number</th><th className="px-3 py-2 text-left font-medium" scope="col">Status</th><th className="px-3 py-2 text-left font-medium" scope="col">Assigned To</th><th>Actions</th></tr></thead><tbody>
        {rows.filter(row => JSON.stringify(row).toLowerCase().includes(search.toLowerCase())).map(row => <tr key={row.id} className="border-t"><td className="px-3 py-3 align-middle">{row.name}</td><td className="px-3 py-3 align-middle">{row.serialNumber}</td><td className="px-3 py-3 align-middle">{row.status}</td><td className="px-3 py-3 align-middle">{row.assignedTo || "Unassigned"}</td><td><Button onClick={()=>setEdit(row)}>Edit</Button><Button disabled={!caps.manage||row.status==='Issued'||row.status==='Retired'} onClick={async()=>{if(!window.confirm('Retire equipment?'))return;try{await retireInventory({data:{id:row.id}});await reload()}catch(e){setError(String(e))}}}>Retire</Button></td></tr>)}
      </tbody></table></div>
    </CardContent></Card>
    <EquipmentRequests/>
    <Card><CardHeader><CardTitle>Recent Issue / Return Activity</CardTitle></CardHeader><CardContent>{history.map(h=><p key={h.id} className="border-b py-2 text-sm">{h.action} · {rows.find(r=>r.id===h.equipmentId)?.name||h.equipmentId} · {h.createdAt} · {h.conditionNote}</p>)}</CardContent></Card>
  </main>
}
