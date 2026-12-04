
import { createServerFn } from '@tanstack/react-start'
import { getRequestHostname } from './hostname.server'
import { isRegisteredCustomerHostname } from './customer-hostname.server'

export const getHostname = createServerFn({
  method: 'GET',
}).handler(async () => {
  return getRequestHostname()
})

export const resolveHostname = createServerFn({
  method: 'GET',
}).handler(async () => {
  const hostname = getRequestHostname()
    // Local corporate website preview
    if (
    process.env.NODE_ENV === 'development' &&
    (hostname === 'localhost' || hostname === '127.0.0.1')
    ) {
    return { type: 'corporate' as const }
    }
  // Public corporate website
  if (
    hostname === 'safeguard-rms.com' ||
    hostname === 'www.safeguard-rms.com'
  ) {
    return { type: 'corporate' as const }
  }

  // Centralized authentication portal
  if (hostname === 'login.safeguard-rms.com') {
    return { type: 'login' as const }
  }

  // Platform administration
  if (hostname === 'platform.safeguard-rms.com') {
    return { type: 'platform' as const }
  }

  // Railway development environment
  if (hostname === 'safeguard-rms-production.up.railway.app') {
    return { type: 'development' as const }
  }

  // Only one-level subdomains are eligible for customer lookup.
  // Other hosts must never be treated as customer environments.
  if (!/^[a-z0-9-]+\.safeguard-rms\.com$/.test(hostname)) {
    return { type: 'unknown' as const }
  }

  const registered = await isRegisteredCustomerHostname(hostname)

  if (registered) {
    return { type: 'customer' as const }
  }

  return { type: 'unknown' as const }
})
