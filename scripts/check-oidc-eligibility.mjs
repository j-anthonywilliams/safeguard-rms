import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const source = readFileSync('src/lib/platform-auth.server.ts', 'utf8')
assert.match(source, /NOT EXISTS \(\s*SELECT 1 FROM platform_user_roles[\s\S]*?platform_role = 'support'/)
assert.match(source, /platform_customer_memberships m/)
assert.match(source, /m\.status = 'active'/)
assert.match(source, /c\.status = 'active'/)
assert.match(source, /return canUseCustomerOidc\(user\.id\)/)
console.log('OIDC eligibility static checks passed (not an integration test).')
