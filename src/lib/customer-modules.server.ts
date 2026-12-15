import { getPlatformDb } from './platform-db.server'
import { getRequestHostname } from './hostname.server'
import { resolveCustomerHostname } from './customer-hostname.server'
export type OptionalModule = 'resources' | 'personnel'
export async function getCustomerModules() {
  const customer = await resolveCustomerHostname(getRequestHostname())
  if (!customer?.provisioned) throw new Error('Customer unavailable')
  const result = await getPlatformDb().query<{resources:boolean; personnel:boolean}>(
    'SELECT resources_enabled AS resources, personnel_enabled AS personnel FROM platform_customers WHERE id=$1 AND status=\'active\'', [customer.id])
  if (!result.rows[0]) throw new Error('Customer unavailable')
  return result.rows[0]
}
export async function requireCustomerModule(module: OptionalModule) {
  if (!(await getCustomerModules())[module]) throw new Error('This module is not enabled for your organization')
}
