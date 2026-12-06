import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const read = (name) => readFileSync(new URL(`../src/lib/${name}`, import.meta.url), 'utf8')
const authorization = read('authorization.server.ts')
const platform = read('platform-authorization.server.ts')
const handoff = read('platform-handoff.server.ts')
const support = read('platform-support-customer.functions.ts')

// These are static regression checks, NOT substitutes for integration or penetration tests.
assert.match(authorization, /globalRole === 'support'/, 'Customer operational authorization must deny global Support')
assert.match(platform, /platformRole === 'support'/, 'Platform customer access must deny Support')
assert.match(handoff, /h\.consumed_at IS NULL/, 'Handoffs must be single-use')
assert.match(handoff, /h\.expires_at > NOW\(\)/, 'Handoffs must expire')
assert.match(handoff, /verifyCustomerServiceCredential/, 'Handoff redemption must authenticate the customer service')
assert.match(support, /requirePlatformSession\(\)/, 'Support summary requires a verified platform session')
assert.match(support, /role !== 'support'/, 'Support summary must check role')
assert.doesNotMatch(support, /getDb\s*\(/, 'Support summary must not read customer operational database')
console.log('SSO security-boundary static checks passed. Full SSO integration is NOT implemented by these checks.')
