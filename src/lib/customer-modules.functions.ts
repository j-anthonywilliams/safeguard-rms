import { createServerFn } from '@tanstack/react-start'
import { getCustomerModules } from './customer-modules.server'
export const getEnabledModules = createServerFn({method:'GET'}).handler(async () => getCustomerModules())
