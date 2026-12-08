import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/start-server-core'
import { getPlatformAuth, requirePlatformSession } from './platform-auth.server'
import { getPlatformRole } from './platform-authorization.server'
import { getPlatformDb } from './platform-db.server'
import { encryptOidcSecret } from './platform-customer-oidc.server'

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
    if (!client.client_id || !client.client_secret) throw new Error('OIDC provider returned incomplete credentials')
    const issuerUrl = `${configured.origin}/api/platform-auth`
    // Fail closed if a customer already has a registration; do not silently rotate credentials.
    await getPlatformDb().query(
      `INSERT INTO public.platform_customer_oidc_clients
         (customer_id, client_id, encrypted_client_secret, redirect_uri, issuer_url)
       VALUES ($1,$2,$3,$4,$5)`,
      [data.customerId, client.client_id, encryptOidcSecret(client.client_secret, data.customerId), redirectUri, issuerUrl],
    )
    return {
      clientId: client.client_id,
      clientSecret: client.client_secret,
      redirectUri,
    }
  })

/** Import credentials from an already-registered OIDC client, once. */
export const importExistingCustomerOidcClient = createServerFn({ method: 'POST' })
  .inputValidator((input: { customerId: string; clientId: string; clientSecret: string }) => input)
  .handler(async ({ data }) => {
    const headers = getRequestHeaders()
    const origin = headers.get('origin')
    if (origin !== 'https://login.safeguard-rms.com' ||
        process.env.PLATFORM_AUTH_URL !== origin) throw new Error('Invalid registration origin')
    const session = await requirePlatformSession()
    if ((await getPlatformRole(session.user.id)) !== 'backend') throw new Error('Backend authorization required')
    if (!/^[a-f0-9-]{36}$/i.test(data.customerId) || !data.clientId ||
        !data.clientSecret || data.clientId.length > 512 || data.clientSecret.length > 2048) {
      throw new Error('Invalid client registration')
    }
    const result = await getPlatformDb().query<{ domain: string }>(
      `SELECT d.domain FROM platform_customers c
       JOIN platform_customer_domains d ON d.customer_id = c.id
       WHERE c.id=$1 AND c.status='active' AND d.is_primary=TRUE AND d.is_active=TRUE LIMIT 1`,
      [data.customerId],
    )
    if (result.rows.length !== 1) throw new Error('Customer domain unavailable')
    const url = new URL(result.rows[0].domain)
    if (url.protocol !== 'https:' || url.username || url.password || url.port ||
        !/^[a-z0-9-]+\.safeguard-rms\.com$/.test(url.hostname) ||
        ['login','platform','www'].includes(url.hostname.split('.')[0])) {
      throw new Error('Invalid customer OIDC domain')
    }
    const redirectUri = `${url.origin}/api/auth/oauth2/callback/safeguard-platform`
    await getPlatformDb().query(
      `INSERT INTO public.platform_customer_oidc_clients
         (customer_id,client_id,encrypted_client_secret,redirect_uri,issuer_url)
       VALUES ($1,$2,$3,$4,$5)`,
      [data.customerId, data.clientId, encryptOidcSecret(data.clientSecret, data.customerId),
       redirectUri, 'https://login.safeguard-rms.com/api/platform-auth'],
    )
    return { stored: true }
  })
