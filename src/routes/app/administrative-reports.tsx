import { getEnabledModules } from '@/lib/customer-modules.functions'
import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { getPersonnelWorkspace,createAdministrativeReport,reviewPersonnelRequest, getAdministrativeIncidentOptions } from '@/lib/personnel-workflows.functions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
export const Route=createFileRoute('/app/administrative-reports')({ beforeLoad: async () => { if (!(await getEnabledModules()).personnel) throw new Error('Module disabled') },component:AdministrativePage})
type Data=Awaited<ReturnType<typeof getPersonnelWorkspace>>
function formatReportDate(
  value: string | Date | null | undefined
): string {
  if (!value) return 'Date not specified'

  const date = value instanceof Date
    ? value
    : new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Date not specified'
  }

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'UTC',
  })
}
function AdministrativePage(){const [incidentOptions,setIncidentOptions]=useState<{id:string;reportNumber:string;incidentDate:string}[]>([]),[data,setData]=useState<Data|null>(null),[error,setError]=useState(''),[title,setTitle]=useState(''),[narrative,setNarrative]=useState(''),[reviewNotes,setReviewNotes]=useState<Record<string,string>>({}),[incidentDate,setIncidentDate]=useState(''),[reason,setReason]=useState('administrative'),[otherReason,setOtherReason]=useState(''),[incidentLocation,setIncidentLocation]=useState(''),[involvedPerson,setInvolvedPerson]=useState(''),[witnesses,setWitnesses]=useState(''),[actionsTaken,setActionsTaken]=useState(''),[incidentId,setIncidentId]=useState('')
 const load=async()=>{try{setData(await getPersonnelWorkspace());setError('')}catch(e){setError(String(e))}};useEffect(()=>{void load();void getAdministrativeIncidentOptions().then(setIncidentOptions).catch(()=>{})},[])
 const manager=data&&['office_staff','supervisor','admin','backend'].includes(data.role), reviewer=data&&['supervisor','admin','backend'].includes(data.role)
 const run=async(fn:()=>Promise<unknown>)=>{try{await fn();await load()}catch(e){setError(String(e))}}
 const decision=(id:string,value:'approved'|'rejected')=>void run(()=>reviewPersonnelRequest({data:{kind:'administrative_report',id,decision:value,note:reviewNotes[id]||''}}))
 return <main className="mx-auto max-w-5xl space-y-6 p-6"><h1 className="text-2xl font-semibold">Administrative Reports</h1><p className="text-sm text-muted-foreground">Personnel data — access restricted by role and customer.</p>{error&&<p role="alert" className="text-destructive">{error}</p>}
 {manager&&<section className="space-y-3 rounded-lg border p-4"><h2 className="font-semibold">New Administrative Report</h2><Input placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)}/><div className="grid gap-3 md:grid-cols-2"><label className="space-y-1 text-sm">Date of incident<Input type="date" value={incidentDate} onChange={e=>setIncidentDate(e.target.value)}/></label><label className="space-y-1 text-sm">Reason for report<select className="w-full rounded border bg-background p-2" value={reason} onChange={e=>setReason(e.target.value)}>{[['administrative','Administrative'],['injured_on_duty','Injured on duty'],['use_of_force','Use of force'],['lost_department_property','Lost department property'],['damaged_department_property','Damaged department property'],['lost_citizen_property','Lost citizen property'],['damaged_citizen_property','Damaged citizen property'],['department_vehicle_accident','Department vehicle accident'],['other','Other']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div>{reason==='other'&&<Input placeholder="Specify reason" value={otherReason} onChange={e=>setOtherReason(e.target.value)}/>}<Input placeholder="Incident location" value={incidentLocation} onChange={e=>setIncidentLocation(e.target.value)}/><Input placeholder="Involved person / employee name" value={involvedPerson} onChange={e=>setInvolvedPerson(e.target.value)}/><Input placeholder="Witnesses (optional)" value={witnesses} onChange={e=>setWitnesses(e.target.value)}/><textarea className="w-full rounded border p-2" placeholder="Actions taken" value={actionsTaken} onChange={e=>setActionsTaken(e.target.value)}/><label className="block space-y-1 text-sm">Associated incident report (optional)<select className="w-full rounded border bg-background p-2" value={incidentId} onChange={e=>setIncidentId(e.target.value)}><option value="">No associated incident</option>{incidentOptions.map(i=><option key={i.id} value={i.id}>{i.reportNumber} · {formatReportDate(i.incidentDate)}</option>)}</select></label><textarea className="w-full rounded border p-2" placeholder="Narrative" rows={5} value={narrative} onChange={e=>setNarrative(e.target.value)}/><Button onClick={()=>void run(async()=>{await createAdministrativeReport({data:{title,narrative,subjectUserId:null,incidentDate:incidentDate||null,reportReason:reason,otherReason,incidentLocation,involvedPerson,witnesses,actionsTaken,incidentId:incidentId||null}});setTitle('');setNarrative('');setIncidentDate('');setReason('administrative');setOtherReason('');setIncidentLocation('');setInvolvedPerson('');setWitnesses('');setActionsTaken('');setIncidentId('')})}>Submit for Review</Button></section>}
 <section className="rounded-lg border p-4"><h2 className="mb-3 font-semibold">Administrative Reports</h2>{data?.reports.map(r=><div key={r.id} className="space-y-2 border-t py-3"><div className="flex justify-between gap-3"><span className="font-medium">{r.title} · {r.status==='pending'?'Awaiting Supervisor':r.status==='pending_manager'?'Awaiting Manager':r.status}</span></div><p className="text-xs text-muted-foreground">{r.reportReason?.replaceAll('_',' ')} · {formatReportDate(r.incidentDate)}{r.incidentId ? ' · Linked incident' : ''}</p><p className="whitespace-pre-wrap text-sm">{r.narrative}</p>{reviewer&&((data?.role==='supervisor'&&r.status==='pending')||(['admin','backend'].includes(data?.role||'')&&r.status==='pending_manager'))&&<div className="flex flex-wrap gap-2"><Input placeholder="Review note (required to reject)" value={reviewNotes[r.id]||''} onChange={e=>setReviewNotes(s=>({...s,[r.id]:e.target.value}))}/><Button onClick={()=>decision(r.id,'approved')}>Approve</Button><Button variant="outline" onClick={()=>decision(r.id,'rejected')}>Reject</Button></div>}</div>)}</section>
 </main>}
