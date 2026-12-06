import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const read = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')
const customer = read('src/routes/app/index.tsx')
const loginGate = customer.slice(customer.indexOf('function LoginGate()'), customer.indexOf('function Panel(', customer.indexOf('function LoginGate()')))
assert.match(loginGate, /https:\/\/login\.safeguard-rms\.com\/platform-login/)
assert.doesNotMatch(loginGate, /authClient\.signIn\.social/)
const authorization = read('src/lib/authorization.server.ts')
assert.match(authorization, /globalRole === 'support'/)
assert.match(authorization, /Support cannot access operational customer environments/)
const platform = read('src/lib/platform-authorization.server.ts')
assert.match(platform, /platformRole === 'support'/)
console.log('Central login redirect and existing Support-deny static checks passed.')
console.log('NOTE: Customer SSO session establishment is not implemented by this patch.')
