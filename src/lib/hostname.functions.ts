
import { createServerFn } from '@tanstack/react-start'
import { getRequestHostname } from './hostname.server'
import { resolveCustomerHostname } from './customer-hostname.server'
import { getDb } from './db.server'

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
  if (
    hostname ===
    'safeguard-rms-production.up.railway.app'
  ) {
    return { type: 'development' as const }
  }

  // Reject invalid customer hostnames
  if (!/^[a-z0-9-]+\.safeguard-rms\.com$/.test(hostname)) {
    return { type: 'unknown' as const }
  }

  const customer = await resolveCustomerHostname(hostname)

  if (!customer) {
    console.warn('[Customer Routing] Hostname not registered', {
      hostname,
    })

    return { type: 'unknown' as const }
  }

  if (!customer.provisioned) {
    console.warn('[Customer Routing] Customer not provisioned', {
      hostname,
      customerCode: customer.customerCode,
    })

    return { type: 'customer-unavailable' as const }
  }

  try {
    // getDb already validates the database registry,
    // credentials, connectivity, and customer identity.
    await getDb()

    console.info('[Customer Routing] Database verified', {
      hostname,
      customerCode: customer.customerCode,
    })

    return { type: 'customer' as const }
  } catch (error) {
    const knownErrors = [
      'Customer database unavailable',
      'Customer database registry mismatch',
      'Customer database credentials unavailable',
      'Customer database identity mismatch',
      'Customer encryption key unavailable',
      'Invalid credential envelope',
    ]

    const message =
      error instanceof Error ? error.message : ''

    const code =
      typeof error === 'object' &&
      error !== null &&
      'code' in error
        ? String(error.code)
        : 'UNKNOWN'

    console.error('[Customer Routing] Database verification failed', {
      hostname,
      customerCode: customer.customerCode,
      errorCode: /^[A-Z0-9_]{1,30}$/.test(code)
        ? code
        : 'UNKNOWN',
      reason: knownErrors.includes(message)
        ? message
        : 'Database connection or credential verification failed',
    })

    return { type: 'customer-unavailable' as const }
  }
})
