import { createServerFn } from '@tanstack/react-start'
import { requireRole } from './authorization.server'
import { PAYROLL_ROLES, RECRUITMENT_ROLES, CUSTOMER_USER_MANAGEMENT_ROLES } from './access-control'

const roles = { payroll: PAYROLL_ROLES, recruitment: RECRUITMENT_ROLES, users: CUSTOMER_USER_MANAGEMENT_ROLES }
export const checkModuleAccess = createServerFn({ method: 'GET' })
  .inputValidator((data: { module: keyof typeof roles }) => data)
  .handler(async ({ data }) => {
    if (!Object.prototype.hasOwnProperty.call(roles, data.module)) return false
    try { await requireRole([...roles[data.module]]); return true } catch { return false }
  })
