import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/start-server-core'
import { getPlatformAuth, requirePlatformSession } from './platform-auth.server'
import { getPlatformRole } from './platform-authorization.server'
import { getPlatformDb } from './platform-db.server'

/** Backend-only, first-party OIDC client registration. Never log the secret. */
export const createCustomerOidcClient = createServerFn({ method: 'POST' })
  .inputValidator((input: { customerId: string }) => input)
  .handler(async ({ data }) => {
    const headers = getRequestHeaders()
    const origin = headers.get('origin')
    const configured = new URL(process.env.PLATFORM_AUTH_URL ?? '')
    if (configured.origin !== 'https://login.safeguard-rms.com' || origin !== configured.origin) {
      throw new Error('OIDC client registration must originate from central login')
    }
    const session = await requirePlatformSession()
    if ((await getPlatformRole(session.user.id)) !== 'backend') {
      throw new Error('Backend authorization required')
    }
    if (!/^[a-zA-Z0-9-]{1,128}$/.test(data.customerId)) {
      throw new Error('Invalid customer identifier')
    }
    const result = await getPlatformDb().query<{ name: string; domain: string }>(
      `SELECT c.name, d.domain FROM platform_customers c
       JOIN platform_customer_domains d ON d.customer_id = c.id
       WHERE c.id = $1 AND c.status = 'active'
         AND d.is_primary = TRUE AND d.is_active = TRUE LIMIT 1`,
      [data.customerId],
    )
    const customer = result.rows[0]
    if (!customer) throw new Error('Active customer domain not found')
    const url = new URL(customer.domain)
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !/^[a-z0-9-]+\.safeguard-rms\.com$/.test(url.hostname) ||
        ['login', 'platform', 'www'].includes(url.hostname.split('.')[0])) {
      throw new Error('Customer domain is not eligible for OIDC registration')
    }
    // Better Auth genericOAuth callback for providerId safeguard-platform.
    const redirectUri = `${url.origin}/api/auth/oauth2/callback/safeguard-platform`
    const client = await getPlatformAuth().api.adminCreateOAuthClient({
      headers,
      body: {
        client_name: `SafeGuard-RMS Customer - ${customer.name}`,
        redirect_uris: [redirectUri],
        application_type: 'web',
        token_endpoint_auth_method: 'client_secret_basic',
        scope: 'openid profile email',
      },
    })
    return {
      clientId: client.client_id,
      clientSecret: client.client_secret,
      redirectUri,
    }
  })
