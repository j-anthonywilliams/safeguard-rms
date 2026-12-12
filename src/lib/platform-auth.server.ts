
import { Resend } from 'resend'
import { betterAuth } from 'better-auth'
import { jwt } from 'better-auth/plugins'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { oauthProvider } from '@better-auth/oauth-provider'
import { getRequestHeaders } from '@tanstack/start-server-core'

import { getPlatformDb } from './platform-db.server'

let platformAuthInstance:
  | ReturnType<typeof createPlatformAuth>
  | undefined

/**
 * OIDC login eligibility is not operational customer authorization.
 * Support must not obtain a customer OIDC identity through this endpoint.
 * Customer authorization remains enforced by the customer application's
 * account mapping and requireActiveUser checks.
 */
async function canUseCustomerOidc(userId: string): Promise<boolean> {
  if (!userId) return false
  const result = await getPlatformDb().query<{ allowed: boolean }>(
    `SELECT (
       NOT EXISTS (
         SELECT 1 FROM platform_user_roles
         WHERE user_id = $1 AND platform_role = 'support'
       ) AND (
         EXISTS (
           SELECT 1 FROM platform_user_roles
           WHERE user_id = $1 AND platform_role = 'backend'
         ) OR EXISTS (
           SELECT 1 FROM platform_customer_memberships m
           JOIN platform_customers c ON c.id = m.customer_id
           WHERE m.user_id = $1 AND m.status = 'active'
             AND c.status = 'active'
         )
       )
     ) AS allowed`,
    [userId],
  )
  return result.rows[0]?.allowed === true
}

function createPlatformAuth() {
  const baseURL = process.env.PLATFORM_AUTH_URL
  const secret = process.env.PLATFORM_AUTH_SECRET
  const googleClientId = process.env.GOOGLE_CLIENT_ID
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET

  if (!baseURL) {
    throw new Error(
      'PLATFORM_AUTH_URL is not configured',
    )
  }

  if (!secret) {
    throw new Error(
      'PLATFORM_AUTH_SECRET is not configured',
    )
  }

  return betterAuth({
    baseURL,
    basePath: '/api/platform-auth',
    
    onAPIError: {
      errorURL: '/platform-login',
    },
    secret,

    advanced: {
      cookiePrefix: 'safeguard_platform',
      crossSubDomainCookies: { enabled: true, domain: 'safeguard-rms.com' },
    },

    database: getPlatformDb(),

    account: {
      accountLinking: {
        enabled: true,
        disableImplicitLinking: true,
        requireEmailVerification: true,
        // Do not bypass provider email verification for explicit linking.
        trustedProviders: [],
        allowDifferentEmails: false,
        updateUserInfoOnLink: false,
      },
    },

    user: {
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
          if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) throw new Error('Email delivery not configured')
          const result = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: process.env.RESEND_FROM_EMAIL, to: user.email, subject: 'Confirm SafeGuard-RMS email change', text: `Confirm your requested change to ${newEmail}: ${url}` })
          if (result.error) throw new Error('Email change confirmation delivery failed')
        },
      },
    },
    emailVerification: {
      sendVerificationEmail: async ({ user, url }) => {
        if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) throw new Error('Email delivery not configured')
        const result = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: process.env.RESEND_FROM_EMAIL, to: user.email, subject: 'Verify SafeGuard-RMS email', text: `Verify your email: ${url}` })
        if (result.error) throw new Error('Verification delivery failed')
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) throw new Error('Email delivery not configured')
        const result = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: process.env.RESEND_FROM_EMAIL, to: user.email, subject: 'SafeGuard-RMS password reset', text: `Reset your password: ${url}` })
        if (result.error) throw new Error('Password reset delivery failed')
      },
    },

    trustedOrigins: [
      'https://login.safeguard-rms.com',
      'https://platform.safeguard-rms.com',
    ],
    
    socialProviders:
      googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,

              // Prevent automatic creation of new platform accounts.
              disableImplicitSignUp: true,
            },
          }
        : {},

    plugins: [
      jwt(),

      oauthProvider({
        loginPage: '/platform-login',
        consentPage: '/platform-consent',

        scopes: [
          'openid',
          'profile',
          'email',
        ],

        allowDynamicClientRegistration: false,
        clientRegistrationRequirePKCE: true,

        clientPrivileges: async ({ user, session }) => {
          if (!user?.id || !session?.userId) {
            return false
          }

          if (user.id !== session.userId) {
            return false
          }

          return canUseCustomerOidc(user.id)
        },
      }),

      tanstackStartCookies(),
    ],
  })
}

export function getPlatformAuth() {
  return (
    platformAuthInstance ??=
      createPlatformAuth()
  )
}

// Required by the Better Auth CLI for schema generation.
export const auth = getPlatformAuth()

export async function getPlatformSession() {
  const session = await getPlatformAuth().api.getSession({
    headers: getRequestHeaders(),
  })
  if (!session) return null
  const active = await getPlatformDb().query('SELECT id FROM "user" WHERE id=$1 AND NOT EXISTS (SELECT 1 FROM platform_disabled_users WHERE user_id=$1)', [session.user.id])
  return active.rowCount ? session : null
}

export async function requirePlatformSession() {
  const session = await getPlatformSession()

  if (!session?.user?.id) {
    throw new Error(
      'Platform authentication required',
    )
  }

  return session
}
