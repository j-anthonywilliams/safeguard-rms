import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8')
const handoff = read('src/lib/platform-handoff.server.ts')
const auth = read('src/lib/authorization.server.ts')
assert.match(handoff, /resolveGlobalPlatformIdentity/)
assert.match(handoff, /Support operational handoff denied/)
assert.match(handoff, /requireCustomerAccess/)
assert.match(handoff, /consumed_at IS NULL/)
assert.match(handoff, /expires_at > NOW\(\)/)
assert.match(auth, /Support cannot access operational customer environments/)
console.log('SSO handoff issuance static checks passed (not end-to-end SSO).')
