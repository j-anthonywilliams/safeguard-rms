
import { betterAuth } from 'better-auth'
import { genericOAuth } from 'better-auth/plugins'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { Pool } from 'pg'
import { createHash } from 'node:crypto'
import { getRequestHeaders } from '@tanstack/start-server-core'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { getCustomerAuthPolicy } from './customer-auth-policy.server'
import { getCustomerContext } from './customer-context.server'

import { getDb } from './db.server'
import { getRequestHostname } from './hostname.server'
import { getCustomerOidcCredentials } from './platform-customer-oidc.server'

type CachedCustomerAuth = {
  fingerprint: string
  instance: ReturnType<typeof createAuth>
}

// A pool is already scoped to a verified customer database. Keep the
// authentication configuration scoped to the hostname AND OIDC registration.
const authInstances = new WeakMap<Pool, Map<string, CachedCustomerAuth>>()

function oidcFingerprint(
  oidc: Awaited<ReturnType<typeof getCustomerOidcCredentials>>,
): string {
  if (!oidc) return 'disabled'
  // Never put the plaintext client secret in a cache key or log.
  return createHash('sha256')
    .update(JSON.stringify([
      oidc.clientId,
      oidc.clientSecret,
      oidc.discoveryUrl,
      oidc.redirectUri,
    ]))
    .digest('hex')
}

function createAuth(pool: Pool, hostname: string, oidc: Awaited<ReturnType<typeof getCustomerOidcCredentials>>) {
  const googleClientId = process.env.GOOGLE_CLIENT_ID
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET

  const oidcEnabled =
    process.env.CUSTOMER_OIDC_ENABLED === 'true'

  const oidcClientId = oidc?.clientId
  const oidcClientSecret = oidc?.clientSecret
  const oidcDiscoveryUrl = oidc?.discoveryUrl
  if (oidcEnabled && !oidc) throw new Error('Customer OIDC client is not registered')

    return betterAuth({
      baseURL: `https://${hostname}`,
      advanced: { cookiePrefix: `sg_${hostname.split(".")[0]}` },

    trustedOrigins: [
      'https://login.safeguard-rms.com',
      'https://platform.safeguard-rms.com',
    ],

    database: pool,

    emailAndPassword: {
      enabled: true,
    },

    // A Google identity may be created only for an already-provisioned,
    // non-archived employee in this customer database. Preserve the existing
    // employee ID so requireActiveUser() resolves the same identity.
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            // Database hooks may run without an HTTP path during OAuth
            // account creation. Do not reject a verified Google identity
            // merely because context.path is missing.
            // Public email registration is denied in the API middleware below.
            if (!user.email || user.emailVerified !== true) {
              return false
            }

            await getCustomerContext()
            const result = await pool.query<{
              id: string
            }>(
              `SELECT u.id FROM users u
               JOIN app_roles r ON r.user_id = u.id
               WHERE lower(u.email) = lower($1)
                 AND coalesce(u.is_archived, 0) = 0
                 AND r.role IN ('user','supervisor','investigator','office_staff','admin','backend')
               LIMIT 2`,
              [user.email],
            )
            if (result.rows.length !== 1) {
              console.error(
                '[Google Provisioning] Authorized account lookup failed:',
                { matches: result.rows.length },
              )
              return false
            }

            return { data: { ...user, id: result.rows[0].id } }
          },
        },
      },
    },

    account: {
      accountLinking: {
        enabled: true,

        // Never attach an OAuth identity merely because
        // its email matches an existing customer account.
        disableImplicitLinking: true,

        // Explicit linkSocial() linking is permitted only
        // for the SafeGuard-RMS platform provider.
        trustedProviders: ['safeguard-platform'],

        // The platform and customer account emails must match.
        allowDifferentEmails: false,

        // Do not overwrite the customer profile during linking.
        updateUserInfoOnLink: false,
      },
    },

    socialProviders:
      googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
              // Creation is restricted by databaseHooks.user.create.before below.
              disableImplicitSignUp: false,
            },
          }
        : {},

      hooks: {
        before: createAuthMiddleware(async ctx => {
          const path = ctx.path

          // Never allow public email/password registration to create
          // a Better Auth identity through the preauthorized OAuth hook.
          if (path === '/sign-up/email') {
            throw new APIError('FORBIDDEN', {
              message: 'Public registration is disabled',
            })
          }

          const emailPasswordPaths = [
            '/sign-in/email',
            '/sign-up/email',
          ]

          const socialSignInPath = '/sign-in/social'

          const oauthCallbackPath = '/callback/:id'

          const requiresPolicy =
            emailPasswordPaths.includes(path) ||
            path === socialSignInPath ||
            path === oauthCallbackPath

          if (!requiresPolicy) {
            return
          }

          // Fail closed if the customer policy cannot be retrieved.
          let policy

          try {
            policy = await getCustomerAuthPolicy()
          } catch (error) {
            console.error('[Customer Auth Policy] Lookup failed:', error)

            throw new APIError('FORBIDDEN', {
              message: 'Customer authentication policy unavailable',
            })
          }

          if (
            emailPasswordPaths.includes(path) &&
            !policy.emailPasswordEnabled
          ) {
            throw new APIError('FORBIDDEN', {
              message: 'Email/password authentication is disabled',
            })
          }

          if (path === socialSignInPath) {
            const body = ctx.body as {
              provider?: string
            } | undefined

            const provider = body?.provider

            if (
              provider === 'google' &&
              !policy.googleEnabled
            ) {
              throw new APIError('FORBIDDEN', {
                message: 'Google authentication is disabled',
              })
            }

            if (
              provider === 'safeguard-platform' &&
              !policy.platformSsoEnabled
            ) {
              throw new APIError('FORBIDDEN', {
                message: 'SafeGuard-RMS SSO is disabled',
              })
            }

            // Deny unknown providers rather than accidentally
            // allowing an unconfigured authentication method.
            if (
              provider !== 'google' &&
              provider !== 'safeguard-platform'
            ) {
              throw new APIError('FORBIDDEN', {
                message: 'Authentication provider is not enabled',
              })
            }
          }

          if (path === oauthCallbackPath) {
            const callbackUrl = new URL(ctx.request!.url)

            const pathSegments = callbackUrl.pathname
              .split('/')
              .filter(Boolean)

            const provider = pathSegments[pathSegments.length - 1]

            if (provider === 'google' && !policy.googleEnabled) {
              throw new APIError('FORBIDDEN', {
                message: 'Google authentication is disabled',
              })
            }

            if (
              provider === 'safeguard-platform' &&
              !policy.platformSsoEnabled
            ) {
              throw new APIError('FORBIDDEN', {
                message: 'SafeGuard-RMS SSO is disabled',
              })
            }

            if (
              provider !== 'google' &&
              provider !== 'safeguard-platform'
            ) {
              throw new APIError('FORBIDDEN', {
                message: 'Authentication provider is not enabled',
              })
            }
          }

        }),
      },

    plugins: [
      ...(oidcEnabled &&
      oidcClientId &&
      oidcClientSecret &&
      oidcDiscoveryUrl
        ? [
            genericOAuth({
              config: [
                {
                  providerId: 'safeguard-platform',
                  clientId: oidcClientId,
                  clientSecret: oidcClientSecret,
                  discoveryUrl: oidcDiscoveryUrl,
                  tokenEndpointAuth: {
                    method: 'client_secret_basic',
                  },
                  scopes: [
                    'openid',
                    'profile',
                    'email',
                  ],
                  pkce: true,
                  // OIDC may authenticate or link existing customer users, but it may never create a new customer account.
                  disableSignUp: false,
                },
              ],
            }),
          ]
        : []),

      tanstackStartCookies(),
    ],
  })
}

export async function getAuth() {
  const pool = await getDb()
  const hostname = getRequestHostname()
  let instances = authInstances.get(pool)
  if (!instances) {
    instances = new Map()
    authInstances.set(pool, instances)
  }
  const oidcEnabled = process.env.CUSTOMER_OIDC_ENABLED === 'true'
  // Resolve the customer through the verified hostname/database context.
  // Never accept a customer ID from browser input for credential selection.
  const customer = oidcEnabled ? await getCustomerContext() : null
  const oidc = customer ? await getCustomerOidcCredentials(customer.id) : null
  const fingerprint = `${oidcEnabled}:${oidcFingerprint(oidc)}`
  const cached = instances.get(hostname)
  if (cached?.fingerprint === fingerprint) return cached.instance

  // Rebuild when an OIDC registration is activated, disabled, or rotated.
  // Never reuse a cached provider configuration from another customer.
  const instance = createAuth(pool, hostname, oidc)
  instances.set(hostname, { fingerprint, instance })
  return instance
}

export async function getSession() {
  await getCustomerContext()
  return (await getAuth()).api.getSession({
    headers: getRequestHeaders(),
  })
}
