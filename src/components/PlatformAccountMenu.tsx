import { useEffect, useState } from 'react'

type Account = { id: string; name: string; email: string; image?: string | null }
type Session = { id: string; token: string; expiresAt: string }
async function api(path: string, body?: Record<string, unknown>) {
  const response = await fetch(`/api/platform-auth/${path}`, {
    credentials: 'same-origin', cache: 'no-store',
    ...(body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok || result?.error) throw new Error(result?.message || result?.error?.message || 'Account request failed')
  return result
}
export function PlatformAccountMenu({ role }: { role: string }) {
  const [open, setOpen] = useState(false)
  const [account, setAccount] = useState<Account | null>(null)
  const [name, setName] = useState(''), [image, setImage] = useState(''), [email, setEmail] = useState('')
  const [current, setCurrent] = useState(''), [password, setPassword] = useState('')
  const [sessions, setSessions] = useState<Session[]>([]), [currentId, setCurrentId] = useState('')
  const [providers, setProviders] = useState<string[]>([])
  const [message, setMessage] = useState(''), [busy, setBusy] = useState(false)
  async function load() {
    const data = await api('get-session')
    if (!data?.user) throw new Error('Please sign in again')
    setAccount(data.user); setName(data.user.name); setEmail(data.user.email); setImage(data.user.image || ''); setCurrentId(data.session.id)
    const [s, a] = await Promise.all([api('list-sessions'), api('list-accounts')])
    setSessions(s); setProviders(a.map((x: { providerId: string }) => x.providerId))
  }
  useEffect(() => { if (open) void load().catch(e => setMessage(e.message)) }, [open])
  async function run(action: () => Promise<void>) {
    setBusy(true); setMessage('')
    try { await action() } catch (e) { setMessage(e instanceof Error ? e.message : 'Account request failed') } finally { setBusy(false) }
  }
  async function logout() { await api('sign-out', {}); window.location.replace('https://login.safeguard-rms.com/platform-login') }
  const button = 'rounded border px-3 py-2 text-sm disabled:opacity-50'
  const field = 'w-full rounded border bg-background px-3 py-2'
  return <div className="mt-auto border-t pt-3 space-y-2">
    <button className="block w-full text-left font-medium" onClick={() => setOpen(!open)} aria-expanded={open}>My Account <span className="text-xs capitalize">({role})</span></button>
    <button className="text-sm text-red-600" disabled={busy} onClick={() => void run(logout)}>Log Out</button>
    {!open && message && <p role="status" className="text-sm">{message}</p>}
    {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"><section role="dialog" aria-modal="true" aria-label="My Account" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-background text-foreground p-6 space-y-4 shadow-xl">
      <div className="flex justify-between"><h2 className="text-xl font-semibold">My Account</h2><button onClick={() => {setOpen(false);setCurrent('');setPassword('')}}>Close</button></div>
      <p role="status" className="text-sm">{message}</p>
      {account && <><p className="text-sm">{account.email} · {role}</p>
      <form className="space-y-2" onSubmit={e => {e.preventDefault();void run(async()=>{await api('update-user',{name:name.trim(),image:image.trim()||null});await load();setMessage('Profile saved')})}}>
        <label className="block">Name<input className={field} required maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
        <label className="block">Profile picture URL<input className={field} type="url" value={image} onChange={e=>setImage(e.target.value)}/></label>
        <button className={button} disabled={busy||!name.trim()}>Save Profile</button>
      </form>
      <form className="space-y-2 border-t pt-3" onSubmit={e=>{e.preventDefault();void run(async()=>{await api('change-email',{newEmail:email.trim(),callbackURL:'https://login.safeguard-rms.com/platform-customers'});setMessage('Check your email for verification instructions')})}}>
        <label className="block">Email address<input className={field} type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><button className={button} disabled={busy||email===account.email}>Request Email Change</button>
      </form>
      <div className="border-t pt-3 space-y-2"><h3 className="font-medium">Sign-in methods</h3><p className="text-sm">{providers.join(', ')||'No linked providers returned'}</p>
      {providers.includes('credential') ? <form className="space-y-2" onSubmit={e=>{e.preventDefault();void run(async()=>{await api('change-password',{currentPassword:current,newPassword:password,revokeOtherSessions:true});setCurrent('');setPassword('');await load();setMessage('Password changed')})}}><label className="block">Current password<input className={field} type="password" autoComplete="current-password" required value={current} onChange={e=>setCurrent(e.target.value)}/></label><label className="block">New password<input className={field} type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className={button} disabled={busy}>Change Password</button></form>:<p className="text-sm">Manage your password through your sign-in provider.</p>}</div>
      <div className="border-t pt-3 space-y-2"><h3 className="font-medium">Active sessions</h3>{sessions.map(s=><div key={s.id} className="flex items-center justify-between gap-2 text-sm"><span>{s.id===currentId?'Current session':'Other session'} · expires {new Date(s.expiresAt).toLocaleString()}</span><button className={button} disabled={busy} onClick={()=>void run(async()=>{if(s.id===currentId){await logout();return}await api('revoke-session',{token:s.token});await load();setMessage('Session revoked')})}>Revoke</button></div>)}</div></>}
    </section></div>}
  </div>
}
