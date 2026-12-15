import { equipmentCapabilities } from '@/lib/equipment-inventory.functions'
import { IncidentPeopleEditor } from '@/components/IncidentPeopleEditor'
import { type IncidentPerson } from '@/lib/incident-people'
import { getMyTrainingAssignments } from '@/lib/personnel-workflows.functions'
import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { authClient } from '@/lib/auth-client'
import { getOrganizationStructure } from '@/lib/organization.functions'
import {
  assignIncidentToCaseFile,
  getCaseNotes,
  addCaseNote,
  createAttendanceLog,
  createCaseFile,
  createEvidence,
  createEquipment,
  getDashboardData,
  getIncidentPeople,
  getPanelEvidence,
  reviewIncident as reviewIncidentServer,
  saveIncident,
  updateEvidenceIncident,
} from '@/lib/dashboard.functions'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { AlertTriangle, Archive, ArrowUpRight, Check, ClipboardPlus, Clock3, Crosshair, Eye, FileText, MapPin, MessageSquare, Moon, Package, Plus, ShieldCheck, Sun, Users, X } from 'lucide-react'
import { ACCESS_LABELS, canCreateRecords } from '@/lib/access-control'
import type { AttendanceLogsRow } from '@/lib/db-types'
import type { AccessLevel } from '@/lib/access-control'
import { getDevRole } from '@/lib/dev-accounts'
import { DevAccountSwitcher } from '@/components/DevAccountSwitcher'
import { UserAccountMenu } from '@/components/UserAccountMenu'


interface Incident {
  id: string
  userId: string
  reportNumber: string
  incidentDate: string
  location: string
  city: string
  state: string
  zipCode: string
  subjectName: string
  subjectPhone?: string | null
  subjectDob?: string | null
  violentFlag: string | number
  banBarFlag: string | number
  incidentCodes: string
  disposition: string
  narrative: string
  approvalStatus: 'Pending' | 'Approved' | 'Rejected'
  approvedBy?: string | null
  approvedAt?: string | null
  reviewFeedback?: string | null
  reviewedBy?: string | null
  reviewedAt?: string | null
  createdAt: string
  caseFileId?: string | null
  parentIncidentId?: string | null
  reportType?: string
  clientId?: string | null
  siteId?: string | null
}
interface CaseFile { id: string; userId: string; caseNumber: string; title: string; status: string; leadOfficer?: string | null; createdAt: string; updatedAt: string }
interface Equipment { id: string; name: string; serialNumber: string; status: string; assignedTo?: string; updatedAt: string }
interface Evidence { id: string; itemNumber: string; description: string; location: string; status: string; incidentId?: string | null; createdAt: string }
interface CustodyEvent { id: string; userId: string; evidenceId: string; action: string; actor: string; note?: string; eventAt: string }
interface AppRole { id: string; userId: string; role: AccessLevel; createdAt: string; updatedAt: string }
interface CodeDisposition { code: string; disposition: string }

const canApproveIncidents = (level: AccessLevel) => ['supervisor', 'admin', 'backend'].includes(level)
const approvalBadgeClass: Record<Incident['approvalStatus'], string> = { Pending: 'bg-accent text-accent-foreground', Approved: 'bg-chart-3/20 text-foreground', Rejected: 'bg-destructive/15 text-destructive' }
const getApprovalStatus = (status?: Incident['approvalStatus']) => status || 'Pending'

const DISPOSITIONS = [
  'Open',
  'Cleared by Arrest',
  'Cleared by Citation',
  'Non-Criminal',
  'Cleared by Exception',
] as const

const parseCodeDispositions = (
  incident: Pick<Incident, 'incidentCodes' | 'disposition'>
): CodeDisposition[] => {
  const parseValue = (value: string): unknown => {
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }

  const rawCodes = parseValue(incident.incidentCodes || '')
  const rawDispositions = parseValue(incident.disposition || '')

  // Current format: disposition contains complete code/disposition pairs.
  if (
    Array.isArray(rawDispositions) &&
    rawDispositions.every(
      item =>
        item !== null &&
        typeof item === 'object' &&
        typeof item.code === 'string' &&
        typeof item.disposition === 'string'
    )
  ) {
    return rawDispositions.map(item => ({
      code: item.code,
      disposition: item.disposition,
    }))
  }

  // Legacy format: incidentCodes contains complete pairs.
  if (
    Array.isArray(rawCodes) &&
    rawCodes.every(
      item =>
        item !== null &&
        typeof item === 'object' &&
        typeof item.code === 'string'
    )
  ) {
    return rawCodes.map(item => ({
      code: item.code,
      disposition: item.disposition || '',
    }))
  }

  const codes = Array.isArray(rawCodes)
    ? rawCodes.filter(
        (item): item is string => typeof item === 'string'
      )
    : String(rawCodes).split(',').map(value => value.trim()).filter(Boolean)

  const dispositions = Array.isArray(rawDispositions)
    ? rawDispositions.filter(
        (item): item is string => typeof item === 'string'
      )
    : String(rawDispositions).split(',').map(value => value.trim())

  return codes.map((code, index) => ({
    code,
    disposition: dispositions[index] || dispositions[0] || '',
  }))
}

export const Route = createFileRoute('/app/')({
  head: () => ({ meta: [{ title: 'Command Center · SafeGuard RMS' }, { name: 'description', content: 'SafeGuard RMS public safety report management command center.' }] }),
  component: DashboardHome,
})

function LoadingShell() { return <div className="flex min-h-dvh items-center justify-center bg-background"><div className="flex items-center gap-3 text-sm text-muted-foreground"><ShieldCheck className="size-5 animate-pulse text-primary" /> Loading command center…</div></div> }

function DashboardHome() {
  const { data: session, isPending: authLoading, error: authError } = authClient.useSession()
  const user = session?.user
    ? {
        id: session.user.id,
        email: session.user.email,
        displayName: session.user.name,
      }
    : null
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [caseFiles, setCaseFiles] = useState<CaseFile[]>([])
  const [caseSelections, setCaseSelections] = useState<Record<string, string>>({})
  const [caseLinkBusy, setCaseLinkBusy] = useState<string | null>(null)
  const [openCaseId, setOpenCaseId] = useState<string | null>(null)
  const [caseNotes, setCaseNotes] = useState<{ id: string; note: string; authorId: string; createdAt: string }[]>([])
  const [newCaseNote, setNewCaseNote] = useState('')
  const [caseNoteBusy, setCaseNoteBusy] = useState(false)
  useEffect(() => {
    if (!openCaseId) { setCaseNotes([]); return }
    let active = true
    getCaseNotes({ data: { caseFileId: openCaseId } })
      .then(notes => { if (active) setCaseNotes(notes) })
      .catch(error => { if (active) toast.error(error instanceof Error ? error.message : 'Could not load case notes') })
    return () => { active = false }
  }, [openCaseId])
  const [equipmentAllowed,setEquipmentAllowed]=useState(false)
  useEffect(()=>{equipmentCapabilities().then(c=>setEquipmentAllowed(c.desk)).catch(()=>{})},[])
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [evidence, setEvidence] = useState<Evidence[]>([])
  const [events, setEvents] = useState<CustodyEvent[]>([])
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLogsRow[]>([])
  const [clockBusy, setClockBusy] = useState(false)
  const [activePanel, setActivePanel] = useState<'incident' | 'equipment' | 'evidence' | 'case' | 'review' | null>(null)
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null)
  const [reviewingIncident, setReviewingIncident] = useState<Incident | null>(null)
  const [rejectionFeedback, setRejectionFeedback] = useState('')
  const [reviewBusy, setReviewBusy] = useState(false)
  const [accessLevel, setAccessLevel] = useState<AccessLevel>('user')
  const [dashboardLoadError, setDashboardLoadError] = useState<string | null>(null)
  const [myTraining,setMyTraining]=useState<Awaited<ReturnType<typeof getMyTrainingAssignments>>>([])
  useEffect(()=>{if(!user)return;let live=true;getMyTrainingAssignments().then(rows=>{if(live)setMyTraining(rows)}).catch(()=>{});return()=>{live=false}},[user?.id])
  const [directoryUsers, setDirectoryUsers] = useState<{ id: string; email: string; displayName?: string | null }[]>([])
  

  useEffect(() => {
    if (!user) return

    const loadRecords = async () => {
      try {
        const data = await getDashboardData()
        setDashboardLoadError(null)

        setAccessLevel(data.accessLevel)
        setIncidents(data.incidents)

        setEquipment(
          data.equipment.map(item => ({
            ...item,
            assignedTo: item.assignedTo ?? undefined,
          }))
        )

        setEvents(
          data.events.map(item => ({
            ...item,
            note: item.note ?? undefined,
          }))
        )
        setCaseFiles(data.caseFiles)
        setEvidence(data.evidence)
        setAttendanceLogs(data.attendanceLogs)
        setDirectoryUsers(data.directoryUsers)
      } catch (error) {
        setDashboardLoadError(error instanceof Error ? error.message : 'Unable to load records')
        toast.error('Could not load records', {
          description:
            error instanceof Error
              ? error.message
              : 'Please try again.',
        })
      }
    }

    loadRecords()
  }, [user])

  const availableEquipment = useMemo(() => equipment.filter(item => item.status === 'Available').length, [equipment])
  const activeCases = useMemo(() => caseFiles.filter(file => !['closed', 'archived', 'complete'].includes(file.status.toLowerCase())), [caseFiles])
  const pendingReviews = useMemo(() => incidents.filter(item => getApprovalStatus(item.approvalStatus) === 'Pending'), [incidents])
  const clockEvent = (eventType: 'clock_in' | 'clock_out') => {
    if (!user || clockBusy) return
    setClockBusy(true)
    const saveLog = (latitude: number | null = null, longitude: number | null = null, accuracy: number | null = null) => {
      const log = { userId: user.id, eventType, eventAt: new Date().toISOString(), latitude, longitude, accuracy }
            createAttendanceLog({
        data: {
          eventType: log.eventType,
          latitude: log.latitude,
          longitude: log.longitude,
          accuracy: log.accuracy,
        },
      })
        .then(saved => {
          setAttendanceLogs(current => [saved, ...current])
          toast.success(
            eventType === 'clock_in' ? 'Clocked in' : 'Clocked out',
            {
              description:
                latitude === null
                  ? 'Time recorded. Location was unavailable.'
                  : 'Time and GPS location recorded.',
            },
          )
        })
        .catch((error: Error) =>
          toast.error('Could not record attendance', {
            description: error.message,
          }),
        )
        .finally(() => setClockBusy(false))
    }
    if (!navigator.geolocation) { saveLog(); return }
    navigator.geolocation.getCurrentPosition(position => saveLog(position.coords.latitude, position.coords.longitude, position.coords.accuracy), () => saveLog(), { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 })
  }
  const lastAttendance = attendanceLogs[0]
  const isClockedIn = lastAttendance?.eventType === 'clock_in'
    
  const reviewIncident = (incident: Incident) => { setReviewingIncident(incident); setActivePanel('review') }
  
  const decideIncident = async (
    decision: 'Approved' | 'Rejected',
    feedback: string,
  ) => {
    if (!reviewingIncident || !canApproveIncidents(accessLevel)) {
      return
    }

    if (reviewBusy) {
      return
    }

    if (decision === 'Rejected' && !feedback.trim()) {
      toast.error('Feedback is required', {
        description:
          'Tell the originating officer what needs to change.',
      })
      return
    }

    setReviewBusy(true)

    try {
      const updatedIncident = await reviewIncidentServer({
        data: {
          incidentId: reviewingIncident.id,
          decision,
          feedback: feedback.trim(),
        },
      })

      setIncidents(current =>
        current.map(item =>
          item.id === reviewingIncident.id
            ? updatedIncident
            : item,
        ),
      )

      setActivePanel(null)
      setReviewingIncident(null)
      setRejectionFeedback('')

      toast.success(
        decision === 'Approved'
          ? 'Report approved'
          : 'Report returned to officer',
        {
          description:
            decision === 'Approved'
              ? `${reviewingIncident.reportNumber} is approved.`
              : 'The officer can update the report and resubmit it.',
        },
      )
    } catch (error) {
      toast.error('Could not update review', {
        description:
          error instanceof Error
            ? error.message
            : 'Please try again.',
      })
    } finally {
      setReviewBusy(false)
    }
  }

  useEffect(()=>{if(typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('newReport')==='1'){setEditingIncident(null);setActivePanel('incident');window.history.replaceState({},'',window.location.pathname)}},[])
  const openIncidentEditor = (incident?: Incident) => {
    setEditingIncident(incident || null)
    setActivePanel('incident')
  }
  const openSupplementalEditor = (incident: Incident) => {
    const base = incident.reportNumber.split('.')[0]
    const nextNumber = incidents.filter(item => item.parentIncidentId === incident.id || item.reportNumber.startsWith(`${base}.`)).length + 1
    setEditingIncident({ ...incident, id: '', reportNumber: `${base}.${nextNumber}`, reportType: 'Supplemental', parentIncidentId: incident.id, narrative: '', incidentCodes: '[]', disposition: '[]', approvalStatus: 'Pending', createdAt: new Date().toISOString() })
    setActivePanel('incident')
  }
  const printAllIncidents = () => window.print()
  if (authLoading) return <LoadingShell />
  if (authError) return <p className="p-8">Customer access unavailable. Contact your administrator or return to <a href="https://platform.safeguard-rms.com/platform-customers">Platform Customers</a>.</p>
  if (!user) return <LoginGate />
  const recordUserId = user.id
  const displayUser = user || { id: recordUserId, email: 'development@local', displayName: 'Development officer' }

return (
  <div className="min-h-dvh bg-background text-foreground">

    <main className="mx-auto max-w-[1440px] space-y-7 px-4 py-6 md:px-8 md:py-8">
      <section className="rounded-lg border p-4"><div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">My Training Assignments</h2><a className="text-sm underline" href="/app/training">Training Directory</a></div>{myTraining.length? <table className="w-full text-sm"><thead><tr><th className="text-left">Class</th><th className="text-left">Status</th><th className="text-left">Assigned</th></tr></thead><tbody>{myTraining.map(t=><tr key={t.id} className="border-t"><td className="py-2">{t.title}</td><td>{t.status}</td><td>{new Date(t.assignedAt).toLocaleDateString()}</td></tr>)}</tbody></table>:<p className="text-sm text-muted-foreground">No training assignments.</p>}</section>
      {dashboardLoadError && <div role="alert" className="rounded-md border border-destructive p-3 text-sm text-destructive">Records unavailable: {dashboardLoadError}</div>}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
            Tuesday · September 01, 2026
          </p>

          <h1 className="font-serif text-3xl tracking-tight md:text-4xl">
            Good evening, {displayUser.displayName?.split(' ')[0] || 'Officer'}.
          </h1>

          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Your operational picture at a glance. Keep reports precise, custody continuous, and your team equipped.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-primary/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-primary">
              {ACCESS_LABELS[accessLevel]} access
            </span>

            <span className="text-xs text-muted-foreground">
              Five-level access control is active
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant={isClockedIn ? 'outline' : 'default'}
            onClick={() => clockEvent(isClockedIn ? 'clock_out' : 'clock_in')}
            disabled={clockBusy}
          >
            <MapPin className="size-4" />
            {clockBusy ? 'Locating…' : isClockedIn ? 'Clock out' : 'Clock in'}
          </Button>


        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Metric
          icon={<FileText />}
          label="Open reports"
          value={String(incidents.length)}
          detail="Needs disposition review"
          accent="bg-primary"
        />

        <Metric
          icon={<AlertTriangle />}
          label="Flagged subjects"
          value={String(
            incidents.filter(
              i => Number(i.violentFlag) || Number(i.banBarFlag)
            ).length
          )}
          detail="Violent or ban / bar"
          accent="bg-destructive"
        />

        <Metric
          icon={<ClipboardPlus />}
          label="Active cases"
          value={String(activeCases.length)}
          detail="Open operational files"
          accent="bg-chart-2"
        />

        <Metric
          icon={<Package />}
          label="Available equipment"
          value={String(availableEquipment)}
          detail={`${equipment.length} total tracked`}
          accent="bg-chart-3"
        />

        <Metric
          icon={<Clock3 />}
          label="Custody events"
          value={String(events.length)}
          detail="Latest activity log"
          accent="bg-accent"
        />
      </section>


      {canApproveIncidents(accessLevel) && (
        <Card className="overflow-hidden border-primary/30">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/30 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="size-4" />
                Supervisor Review Queue
              </CardTitle>

              <p className="mt-1 text-xs text-muted-foreground">
                {pendingReviews.length === 0
                  ? 'No reports are waiting for approval.'
                  : `${pendingReviews.length} report${
                      pendingReviews.length === 1 ? '' : 's'
                    } awaiting supervisory review.`}
              </p>
            </div>

            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {pendingReviews.length} Pending
            </span>
          </CardHeader>

          <CardContent className="p-0">
            {pendingReviews.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
                <Check className="size-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  All reports have been reviewed.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {pendingReviews.map(incident => {
                  const originatingOfficer =
                    directoryUsers.find(
                      officer => officer.id === incident.userId,
                    )

                  return (
                    <div
                      key={incident.id}
                      className="flex flex-col gap-3 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold">
                            {incident.reportNumber}
                          </span>

                          <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                            Pending
                          </span>

                          {incident.reportType === 'Supplemental' && (
                            <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                              Supplemental
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-foreground">
                          {incident.location || 'Location not specified'}
                        </p>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            Incident: {incident.incidentDate}
                          </span>

                          <span>
                            Officer:{' '}
                            {originatingOfficer?.displayName ||
                              originatingOfficer?.email ||
                              'Unknown'}
                          </span>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        onClick={() => reviewIncident(incident)}
                      >
                        <Eye className="mr-2 size-4" />
                        Open Report
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <section
        id="incidents"
        className="scroll-mt-6 grid gap-5 xl:grid-cols-[1.35fr_0.65fr]"
      >
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/30 pb-4">
            <div>
              <CardTitle className="text-base">
                Recent incident reports
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Your latest reports and review status
              </p>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => openIncidentEditor()}
              disabled={!canCreateRecords(accessLevel)}
            >
              Create report
              <ArrowUpRight className="size-3.5" />
            </Button>
          </CardHeader>

          <CardContent className="p-0">
            {incidents.length ? (
              incidents.slice(0, 10).map(item => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 transition-colors last:border-0 hover:bg-muted/30"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                      <FileText className="size-4" />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {item.reportNumber} · {item.location}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        {parseCodeDispositions(item).map((pair, index) => (
                          <span
                            key={`${pair.code}-${index}`}
                            className="rounded bg-secondary px-2 py-1 text-secondary-foreground"
                          >
                            <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
                              Code {index + 1}
                            </span>{' '}
                            <span className="font-medium">{pair.code}</span>
                            <span className="mx-1 text-muted-foreground">→</span>
                            <span className="text-muted-foreground">
                              {pair.disposition}
                            </span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`hidden rounded-full px-2 py-1 font-mono text-[10px] sm:block ${approvalBadgeClass[getApprovalStatus(item.approvalStatus)]}`}
                    >
                      {getApprovalStatus(item.approvalStatus)}
                    </span>

                    <span className="hidden rounded-full bg-accent px-2 py-1 font-mono text-[10px] text-accent-foreground sm:block">
                      {Number(item.violentFlag)
                        ? 'VIOLENT'
                        : Number(item.banBarFlag)
                          ? 'BAN / BAR'
                          : 'STANDARD'}
                    </span>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openIncidentEditor(item)}
                      disabled={!canCreateRecords(accessLevel)}
                    >
                      Edit
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openSupplementalEditor(item)}
                      disabled={!canCreateRecords(accessLevel)}
                    >
                      Supplement
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <Empty
                icon={<FileText />}
                text="No reports yet. Start with the facts."
                action={() => openIncidentEditor()}
              />
            )}
          </CardContent>
        </Card>


      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        {equipmentAllowed && <div id="equipment" className="scroll-mt-6">
          <ActionCard
            icon={<Crosshair />}
            title="Equipment issue desk"
            description={`${equipment.length} assets tracked · ${availableEquipment} ready to issue`}
            action={canCreateRecords(accessLevel) ? 'Issue equipment' : 'Read only'}
            onClick={() =>
              canCreateRecords(accessLevel) &&
              (window.location.href='/app/equipment')
            }
          >
            <div className="flex -space-x-2">
              {equipment.slice(0, 4).map(item => (
                <div
                  key={item.id}
                  className="flex size-8 items-center justify-center rounded-full border-2 border-card bg-secondary font-mono text-[10px] text-secondary-foreground"
                >
                  {item.name.slice(0, 1)}
                </div>
              ))}
            </div>
          </ActionCard>
        </div>}

        <div id="evidence" className="scroll-mt-6 grid gap-3 sm:grid-cols-2">
          <a href="/app/evidence" className="rounded-lg border p-5 hover:bg-muted/30"><h3 className="font-semibold">Evidence Log</h3><p className="text-sm text-muted-foreground">Inspect and edit evidence records</p></a>
          <a href="/app/property" className="rounded-lg border p-5 hover:bg-muted/30"><h3 className="font-semibold">Property Log</h3><p className="text-sm text-muted-foreground">Inspect and edit property records</p></a>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/30 pb-4">
            <div>
              <CardTitle className="text-base">Case files</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Manage cases and their related reports.
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setActivePanel('case')}
              disabled={!canCreateRecords(accessLevel)}
            >
              <Plus className="size-3.5" />
              New case
            </Button>
          </CardHeader>

          <CardContent className="p-0">
            {caseFiles.length ?
              openCaseId ? (() => {
                const file = caseFiles.find(item => item.id === openCaseId)
                if (!file) return <p className="p-5 text-sm">Case file not found.</p>
                const linked = incidents.filter(item => item.caseFileId === file.id)
                return <div className="space-y-5 p-5">
                  <Button variant="outline" size="sm" onClick={() => setOpenCaseId(null)}>Back to case files</Button>
                  <div><h3 className="text-lg font-semibold">{file.caseNumber} · {file.title}</h3>
                    <p className="text-sm text-muted-foreground">{file.status} · Lead: {file.leadOfficer || 'Unassigned'}</p></div>
                  <section className="space-y-3 rounded-md border p-4">
                    <h4 className="font-semibold">Case Notes</h4>
                    {caseNotes.length ? caseNotes.map(note => <div key={note.id} className="border-b pb-3 last:border-0">
                      <p className="whitespace-pre-wrap text-sm">{note.note}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{directoryUsers.find(user => user.id === note.authorId)?.displayName || directoryUsers.find(user => user.id === note.authorId)?.email || note.authorId} · {note.createdAt}</p>
                    </div>) : <p className="text-sm text-muted-foreground">No case notes yet.</p>}
                    {canCreateRecords(accessLevel) && <><textarea className="w-full rounded-md border bg-background p-2 text-sm" rows={3} maxLength={10000}
                      placeholder="Add a case note" value={newCaseNote} onChange={event => setNewCaseNote(event.target.value)} />
                      <Button size="sm" disabled={caseNoteBusy || !newCaseNote.trim()} onClick={async () => {
                        setCaseNoteBusy(true)
                        try { await addCaseNote({ data: { caseFileId: file.id, note: newCaseNote } });
                          setCaseNotes(await getCaseNotes({ data: { caseFileId: file.id } })); setNewCaseNote(''); toast.success('Case note saved')
                        } catch (error) { toast.error(error instanceof Error ? error.message : 'Could not save case note') }
                        finally { setCaseNoteBusy(false) }
                      }}>Save Note</Button></>}
                  </section>
                  <section className="space-y-3 rounded-md border p-4">
                    <h4 className="font-semibold">Associated Reports ({linked.length})</h4>
                    {linked.length ? linked.map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b py-2 last:border-0">
                      <div><p className="text-sm font-medium">{item.reportNumber} · {item.subjectName}</p><p className="text-xs text-muted-foreground">{item.approvalStatus} · {item.incidentDate}</p></div>
                      <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => { setEditingIncident(item); setActivePanel('incident') }}>Open Report</Button>
                        {!item.parentIncidentId && <Button size="sm" variant="outline" disabled={caseLinkBusy !== null || !canCreateRecords(accessLevel)} onClick={async () => {
                          setCaseLinkBusy(file.id)
                          try { await assignIncidentToCaseFile({ data: { incidentId: item.id, caseFileId: null } }); const refreshed = await getDashboardData(); setIncidents(refreshed.incidents); setCaseFiles(refreshed.caseFiles); setCaseSelections(prev => ({ ...prev, [file.id]: '' })); toast.success('Report removed') }
                          catch (error) { toast.error(error instanceof Error ? error.message : 'Unable to unlink report') }
                          finally { setCaseLinkBusy(null) }
                        }}>Remove</Button>}</div>
                    </div>) : <p className="text-sm text-muted-foreground">No associated reports.</p>}
                    <div className="flex flex-wrap gap-2"><select className="rounded-md border bg-background p-2 text-xs" aria-label="Select report to add"
                      value={caseSelections[file.id] || ''} onChange={event => setCaseSelections(prev => ({ ...prev, [file.id]: event.target.value }))}>
                      <option value="">Select existing report</option>
                      {incidents.filter(item => !item.parentIncidentId && item.caseFileId !== file.id).map(item => <option key={item.id} value={item.id}>{item.reportNumber}</option>)}
                    </select><Button variant="outline" size="sm" disabled={!caseSelections[file.id] || caseLinkBusy !== null || !canCreateRecords(accessLevel)} onClick={async () => {
                      setCaseLinkBusy(file.id)
                      try { await assignIncidentToCaseFile({ data: { incidentId: caseSelections[file.id], caseFileId: file.id } }); const refreshed = await getDashboardData(); setIncidents(refreshed.incidents); setCaseFiles(refreshed.caseFiles); setCaseSelections(prev => ({ ...prev, [file.id]: '' })); toast.success('Report linked') }
                      catch (error) { toast.error(error instanceof Error ? error.message : 'Unable to link report') }
                      finally { setCaseLinkBusy(null) }
                    }}>Add Report</Button></div>
                  </section>
                </div>
              })() : caseFiles.map(file => <div key={file.id} className="flex items-center justify-between gap-3 border-b px-5 py-3 last:border-0">
                <div><p className="text-sm font-medium">{file.caseNumber} · {file.title}</p>
                  <p className="text-xs text-muted-foreground">{file.status} · {incidents.filter(item => item.caseFileId === file.id).length} report(s)</p>
                  <p className="text-xs text-muted-foreground">{incidents.filter(item => item.caseFileId === file.id).map(item => item.reportNumber).join(', ') || 'No reports linked'}</p></div>
                <Button variant="outline" size="sm" onClick={() => { setNewCaseNote(''); setOpenCaseId(file.id) }}>Open Case File</Button>
              </div>)
             : (
              <Empty
                icon={<ClipboardPlus />}
                text="No case files yet."
                action={() => setActivePanel('case')}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/30 pb-4">
            <div>
              <CardTitle className="text-base">
                Printable reports
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Print the incident register.
              </p>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={printAllIncidents}
            >
              <FileText className="size-3.5" />
              Print all
            </Button>
          </CardHeader>

          <CardContent>
            <p className="text-sm text-muted-foreground">
              {incidents.length} report{incidents.length === 1 ? '' : 's'} ready to print.
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="hidden print:block">
        <h1 className="mb-6 text-2xl font-bold">
          SafeGuard RMS — Incident Report Register
        </h1>

        {incidents.map(item => (
          <article
            key={item.id}
            className="mb-8 break-inside-avoid border-b border-foreground pb-5"
          >
            <h2 className="text-lg font-bold">
              {item.reportNumber}{' '}
              {item.reportType && item.reportType !== 'Original'
                ? `· ${item.reportType}`
                : ''}
            </h2>

            <p>
              Incident date: {item.incidentDate} · Location: {item.location},{' '}
              {item.city}, {item.state} {item.zipCode}
            </p>

            <p>
              Subject: {item.subjectName} · Flags:{' '}
              {Number(item.violentFlag) ? 'Violent ' : ''}
              {Number(item.banBarFlag) ? 'Ban / Bar' : 'None'}
            </p>

            <p>
              Codes / dispositions:{' '}
              {parseCodeDispositions(item)
                .map(pair => `${pair.code} — ${pair.disposition}`)
                .join('; ')}
            </p>

            <p className="mt-2 whitespace-pre-wrap">
              {item.narrative}
            </p>
          </article>
        ))}
      </section>
    </main>

{activePanel === 'review' &&
  reviewingIncident &&
  canApproveIncidents(accessLevel) && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-sm">
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-xl border border-border bg-card p-6 shadow-xl">

        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-muted-foreground">
              Incident Report Review
            </p>
            <h2 className="text-xl font-semibold">
              Report {reviewingIncident.reportNumber}
            </h2>
          </div>

          <Button
            variant="ghost"
            size="icon"
            disabled={reviewBusy}
            onClick={() => {
              setActivePanel(null)
              setReviewingIncident(null)
              setRejectionFeedback('')
            }}
            aria-label="Close review"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="grid gap-4 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted-foreground">
              Incident Date
            </p>
            <p>{reviewingIncident.incidentDate}</p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Approval Status
            </p>
            <p>{reviewingIncident.approvalStatus}</p>
          </div>

          <div className="sm:col-span-2">
            <p className="text-xs text-muted-foreground">
              Location
            </p>
            <p>
              {reviewingIncident.location},{' '}
              {reviewingIncident.city},{' '}
              {reviewingIncident.state}{' '}
              {reviewingIncident.zipCode}
            </p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Subject
            </p>
            <p>{reviewingIncident.subjectName || 'Not provided'}</p>
          </div>

          <div>
            <p className="text-xs text-muted-foreground">
              Report Type
            </p>
            <p>{reviewingIncident.reportType}</p>
          </div>

          <div className="sm:col-span-2">
            <p className="text-xs text-muted-foreground">
              Incident Codes / Dispositions
            </p>
            {parseCodeDispositions(reviewingIncident).map(
              (pair, index) => (
                <p key={index}>
                  {pair.code} — {pair.disposition}
                </p>
              ),
            )}
          </div>

          <div className="sm:col-span-2">
            <p className="mb-2 text-xs font-medium">
              Narrative
            </p>
            <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-md bg-muted/30 p-4">
              {reviewingIncident.narrative}
            </div>
          </div>
        </div>

        {reviewingIncident.approvalStatus !== 'Approved' && (
          <div className="mt-5 space-y-3">
            <label
              htmlFor="rejection-feedback"
              className="text-sm font-medium"
            >
              Review Feedback
            </label>

            <textarea
              id="rejection-feedback"
              value={rejectionFeedback}
              onChange={event =>
                setRejectionFeedback(event.target.value)
              }
              placeholder="Explain required corrections if rejecting this report..."
              className="min-h-24 w-full rounded-md border border-input bg-transparent p-3 text-sm"
            />

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                disabled={reviewBusy}
                onClick={() =>
                  void decideIncident(
                    'Rejected',
                    rejectionFeedback,
                  )
                }
              >
                Reject Report
              </Button>

              <Button
                disabled={reviewBusy}
                onClick={() =>
                  void decideIncident(
                    'Approved',
                    rejectionFeedback,
                  )
                }
              >
                Approve Report
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )}

{activePanel && activePanel !== 'review' && (
  <Panel
    type={activePanel}
    userId={recordUserId}
    accessLevel={accessLevel}
    directoryUsers={directoryUsers}
    caseFiles={caseFiles}
    initialIncident={editingIncident}
    onClose={() => {
      setActivePanel(null)
      setEditingIncident(null)
    }}
    onSaved={() => {
      setActivePanel(null)
      setEditingIncident(null)
      window.location.reload()
    }}
  />
)}

{import.meta.env.DEV && <DevAccountSwitcher />}
 
  </div>
)}

function Panel({type, accessLevel, directoryUsers, caseFiles, initialIncident, onClose, onSaved}: {
  type: 'incident' | 'equipment' | 'evidence' | 'case'; userId: string; accessLevel: AccessLevel;
  directoryUsers: {id:string; email:string; displayName?:string|null}[]; caseFiles: CaseFile[];
  initialIncident: Incident|null; onClose:()=>void; onSaved:()=>void;
}) {
  const i = initialIncident
  const [fields,setFields] = useState<Record<string,string>>({incidentDate:i?.incidentDate?.slice(0,10)||new Date().toISOString().slice(0,10),location:i?.location||'',city:i?.city||'',state:i?.state||'',zipCode:i?.zipCode||'',subjectName:i?.subjectName||'',subjectPhone:i?.subjectPhone||'',subjectDob:i?.subjectDob?.slice(0,10)||'',narrative:i?.narrative||'',clientId:i?.clientId||'',siteId:i?.siteId||'',caseFileId:i?.caseFileId||'',caseNumber:'',title:'',name:'',serialNumber:'',assignedTo:'',itemNumber:'',description:''})
  const [codes,setCodes] = useState<CodeDisposition[]>(i?parseCodeDispositions(i):[])
  const [people,setPeople] = useState<IncidentPerson[]>([])
  const [violent,setViolent] = useState(Boolean(Number(i?.violentFlag)))
  const [ban,setBan] = useState(Boolean(Number(i?.banBarFlag)))
  const [org,setOrg] = useState<Awaited<ReturnType<typeof getOrganizationStructure>>|null>(null)
  const [ready,setReady] = useState(false)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  useEffect(()=>{let alive=true; (async()=>{try {
    if(type!=='evidence') {const result=await getOrganizationStructure(); if(alive)setOrg(result)}
    if(type==='incident'&&i?.id){const result=await getIncidentPeople({data:{incidentId:i.id}});if(alive)setPeople(result)}
    if(alive)setReady(true)
  }catch(e){if(alive)setError(e instanceof Error?e.message:'Unable to load form')}})();return()=>{alive=false}},[type,i?.id])
  const change=(key:string,value:string)=>setFields(old=>({...old,[key]:value,...(key==='clientId'?{siteId:''}:{})}))
  const field=(key:string,label:string,required=false,inputType='text')=><label className="space-y-1 text-sm">{label}<Input type={inputType} required={required} value={fields[key]||''} onChange={e=>change(key,e.target.value)}/></label>
  const selectClass='w-full rounded-md border bg-background p-2 text-sm'
  const allowed=canCreateRecords(accessLevel)&&(type==='incident'||accessLevel!=='investigator')
  const save=async()=>{if(!ready||busy||!allowed)return;setBusy(true);setError('');try{
    const assignment={clientId:fields.clientId||null,siteId:fields.siteId||null}
    if(type==='incident'){
      if(codes.some(c=>!c.code.trim()||!c.disposition))throw new Error('Complete or remove each incident code row')
      await saveIncident({data:{...assignment,id:i?.id||null,reportNumber:i?.reportNumber||'',incidentDate:fields.incidentDate,location:fields.location,city:fields.city,state:fields.state,zipCode:fields.zipCode,subjectName:fields.subjectName,subjectPhone:fields.subjectPhone||null,subjectDob:fields.subjectDob||null,violentFlag:Number(violent),banBarFlag:Number(ban),incidentCodes:JSON.stringify(codes.map(c=>c.code)),disposition:JSON.stringify(codes),narrative:fields.narrative,approvalStatus:'Pending',reviewFeedback:null,reviewedBy:null,reviewedAt:null,createdAt:i?.createdAt||new Date().toISOString(),caseFileId:fields.caseFileId||null,parentIncidentId:i?.parentIncidentId||null,reportType:i?.reportType||'Original',involvedPeople:people}})
    }else if(type==='case')await createCaseFile({data:{...assignment,caseNumber:fields.caseNumber,title:fields.title}})
    else if(type==='equipment')await createEquipment({data:{...assignment,name:fields.name,serialNumber:fields.serialNumber,assignedTo:fields.assignedTo}})
    else await createEvidence({data:{itemNumber:fields.itemNumber,description:fields.description,location:fields.location}})
    toast.success('Record saved');onSaved()
  }catch(e){setError(e instanceof Error?e.message:'Unable to save record')}finally{setBusy(false)}}
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"><section role="dialog" aria-modal="true" aria-label="Record editor" className="max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-xl border bg-background p-6 shadow-xl">
    <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">{type==='incident'?(i?.id?'Edit Incident Report':i?.parentIncidentId?'Supplemental Report':'New Incident Report'):type==='case'?'New Case File':type==='equipment'?'Equipment Record':'New Evidence'}</h2><Button type="button" variant="ghost" disabled={busy} onClick={onClose} aria-label="Close"><X/></Button></div>
    {error&&<p role="alert" className="mb-3 text-destructive">{error}</p>}{!allowed&&<p>Not authorized to create or edit this record.</p>}
    {!ready&&!error&&<p>Loading form…</p>}
    {ready&&allowed&&<form onSubmit={e=>{e.preventDefault();void save()}} className="grid gap-4 sm:grid-cols-2">
      {type!=='evidence'&&<><label className="text-sm">Client<select className={selectClass} disabled={Boolean(i?.parentIncidentId)} value={fields.clientId} onChange={e=>change('clientId',e.target.value)}><option value="">Not assigned</option>{org?.clients.filter(c=>c.status==='active'||c.id===fields.clientId).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="text-sm">Site<select className={selectClass} disabled={!fields.clientId||Boolean(i?.parentIncidentId)} value={fields.siteId} onChange={e=>change('siteId',e.target.value)}><option value="">Not assigned</option>{org?.sites.filter(s=>s.clientId===fields.clientId&&(s.status==='active'||s.id===fields.siteId)).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label></>}
      {type==='incident'&&<>{field('incidentDate','Incident date',true,'date')}{field('location','Location',true)}{field('city','City')}{field('state','State')}{field('zipCode','ZIP code')}{field('subjectName','Subject name')}{field('subjectPhone','Subject phone')}{field('subjectDob','Subject date of birth',false,'date')}
      <label><input type="checkbox" checked={violent} onChange={e=>setViolent(e.target.checked)}/> Violent flag</label><label><input type="checkbox" checked={ban} onChange={e=>setBan(e.target.checked)}/> Ban/bar flag</label>
      <label className="sm:col-span-2 text-sm">Case file<select className={selectClass} disabled={Boolean(i?.parentIncidentId||i?.id)} value={fields.caseFileId} onChange={e=>change('caseFileId',e.target.value)}><option value="">Not assigned</option>{caseFiles.map(c=><option key={c.id} value={c.id}>{c.caseNumber} — {c.title}</option>)}</select></label>
      <section className="sm:col-span-2 space-y-2"><h3 className="font-semibold">Incident codes and dispositions</h3>{codes.map((c,n)=><div key={n} className="flex gap-2"><Input aria-label="Incident code" required value={c.code} onChange={e=>setCodes(old=>old.map((v,j)=>j===n?{...v,code:e.target.value}:v))}/><select aria-label="Disposition" className={selectClass} value={c.disposition} onChange={e=>setCodes(old=>old.map((v,j)=>j===n?{...v,disposition:e.target.value}:v))}>{Array.from(new Set([c.disposition,...DISPOSITIONS])).map(d=><option key={d}>{d}</option>)}</select><Button type="button" variant="outline" onClick={()=>setCodes(old=>old.filter((_,j)=>j!==n))}>Remove</Button></div>)}<Button type="button" variant="outline" onClick={()=>setCodes(old=>[...old,{code:'',disposition:'Open'}])}>Add code</Button></section>
      <IncidentPeopleEditor people={people} onChange={setPeople}/><label className="sm:col-span-2 text-sm">Narrative<textarea required className="w-full rounded border bg-background p-2" rows={8} value={fields.narrative} onChange={e=>change('narrative',e.target.value)}/></label></>}
      {type==='case'&&<>{field('caseNumber','Case number',true)}{field('title','Title',true)}</>}
      {type==='equipment'&&<>{field('name','Equipment name',true)}{field('serialNumber','Serial number',true)}<label className="text-sm">Assigned to<select className={selectClass} value={fields.assignedTo} onChange={e=>change('assignedTo',e.target.value)}><option value="">Unassigned</option>{directoryUsers.map(u=><option key={u.id} value={u.displayName||u.email}>{u.displayName||u.email}</option>)}</select></label></>}
      {type==='evidence'&&<>{field('itemNumber','Item number',true)}{field('description','Description',true)}{field('location','Location',true)}</>}
      <div className="sm:col-span-2 flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button type="submit" disabled={busy}>{busy?'Saving…':'Save'}</Button></div>
    </form>}
  </section></div>
}

function Metric({ icon, label, value, detail, accent }: { icon: ReactNode; label: string; value: string; detail: string; accent: string }) { return <Card className="relative overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"><div className={`absolute inset-y-0 left-0 w-1 ${accent}`} /><CardContent className="p-5"><div className="mb-4 flex items-center justify-between"><span className="text-muted-foreground">{icon}</span><span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">Live</span></div><p className="text-3xl font-semibold tracking-tight">{value}</p><p className="mt-1 text-sm font-medium">{label}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></CardContent></Card> }
function Empty({ icon, text, action }: { icon: ReactNode; text: string; action: () => void }) { return <div className="flex flex-col items-center gap-3 px-5 py-12 text-center"><div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">{icon}</div><p className="text-sm text-muted-foreground">{text}</p><Button variant="outline" size="sm" onClick={action}>Get started</Button></div> }
function ActionCard({ icon, title, description, action, onClick, children }: { icon: ReactNode; title: string; description: string; action: string; onClick: () => void; children: ReactNode }) { return <Card className="flex items-center justify-between gap-4 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"><div className="flex min-w-0 items-center gap-4"><div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">{icon}</div><div className="min-w-0"><h2 className="text-sm font-semibold">{title}</h2><p className="mt-1 truncate text-xs text-muted-foreground">{description}</p></div></div><div className="hidden items-center gap-3 sm:flex">{children}<Button variant="outline" size="sm" onClick={onClick} disabled={action === 'Read only'}>{action}</Button></div><Button variant="outline" size="icon" className="sm:hidden" onClick={onClick} disabled={action === 'Read only'} aria-label={action}><ArrowUpRight className="size-4" /></Button></Card> }

function LoginGate() {
  return <p className="p-8">Central sign-in required. <a href="https://login.safeguard-rms.com/platform-login">Sign in</a></p>
}
