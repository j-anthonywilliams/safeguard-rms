import { createServerFn } from '@tanstack/react-start'
import { randomUUID } from 'node:crypto'
import { Pool } from 'pg'
import { hashPassword } from 'better-auth/crypto'
import { requirePlatformSession } from './platform-auth.server'
import { getPlatformDb } from './platform-db.server'
import { decryptCustomerPassword } from './customer-credentials.server'

/** One-time credential enrollment for the acting, verified Backend identity only. */
export const provisionOwnCustomerPassword = createServerFn({ method: 'POST' })
  .inputValidator((data: { customerId: string; newPassword: string }) => data)
  .handler(async ({ data }) => {
    if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(data.customerId) ||
        typeof data.newPassword !== 'string' ||
        data.newPassword.length < 12 || data.newPassword.length > 128) {
      throw new Error('Invalid request')
    }

    const session = await requirePlatformSession()
    const createdAt = new Date(session.session.createdAt).getTime()
    if (!Number.isFinite(createdAt) || createdAt > Date.now() ||
        Date.now() - createdAt > 10 * 60_000) {
      throw new Error('Sign in again before setting a password')
    }

    const platform = getPlatformDb()
    const role = await platform.query(
      `SELECT 1 FROM platform_user_roles WHERE user_id = $1 AND platform_role = 'backend' LIMIT 1`,
      [session.user.id],
    )
    const email = session.user.email?.trim().toLowerCase()
    if (role.rowCount !== 1 || session.user.emailVerified !== true || !email) {
      throw new Error('Verified Backend authentication required')
    }

    const result = await platform.query<{
      customer_code: string
      database_name: string
      database_role: string
      encrypted_password: string | null
      customer_id: string
    }>(`SELECT c.id AS customer_id, c.customer_code, d.database_name,
             d.database_role, d.encrypted_password
       FROM platform_customers c JOIN platform_customer_databases d
         ON d.customer_id = c.id
       WHERE c.id = $1 AND c.status = 'active' AND d.status = 'ready'`,
      [data.customerId])
    if (result.rows.length !== 1) throw new Error('Customer unavailable')
    const entry = result.rows[0]
    if (!/^\d{6}$/.test(entry.customer_code) ||
        entry.database_name !== `customer_${entry.customer_code}` ||
        entry.database_role !== `sg_customer_${entry.customer_code}` ||
        !entry.encrypted_password) {
      throw new Error('Invalid customer database registry')
    }

    const password = decryptCustomerPassword(
      entry.encrypted_password, entry.customer_id, entry.database_role,
    )
    const db = new Pool({
      host: process.env.CUSTOMER_DB_HOST || 'postgres.railway.internal',
      port: 5432,
      database: entry.database_name,
      user: entry.database_role,
      password,
      max: 1,
      connectionTimeoutMillis: 10000,
    })

    try {
      const client = await db.connect()
      try {
        await client.query('BEGIN')

        // Validate the database's own tenant identity before writing credentials.
        const identity = await client.query<{ id: string; customer_code: string }>(
          `SELECT id, customer_code FROM public.customer_settings
           WHERE status = 'active' LIMIT 2`,
        )
        if (identity.rows.length !== 1 ||
            identity.rows[0].id !== entry.customer_id ||
            identity.rows[0].customer_code !== entry.customer_code) {
          throw new Error('Customer database identity mismatch')
        }

        // EXISTS prevents duplicate role rows from appearing as duplicate users.
        // Lock the existing Better Auth identity, never create a second user.
        const users = await client.query<{ id: string }>(
          `SELECT a.id
           FROM public."user" a
           JOIN public.users u ON u.id = a.id
           WHERE lower(trim(u.email)) = $1
             AND lower(trim(a.email)) = $1
             AND EXISTS (
               SELECT 1 FROM public.app_roles r
               WHERE r.user_id = u.id AND r.role IN ('admin', 'backend')
             )
           LIMIT 2 FOR UPDATE OF a`,
          [email],
        )
        if (users.rows.length !== 1) {
          throw new Error('Matching customer account unavailable')
        }
        const userId = users.rows[0].id
        const credential = await client.query<{ id: string; password: string | null }>(
          `SELECT id, password FROM public.account
           WHERE "userId" = $1 AND "providerId" = 'credential'
           FOR UPDATE`,
          [userId],
        )
        if (credential.rows.length > 1) throw new Error('Duplicate credential records')
        if (credential.rows.some(row => row.password)) {
          throw new Error('Password already configured')
        }

        // Use the same Better Auth hashing implementation as password sign-in.
        const hash = await hashPassword(data.newPassword)
        if (credential.rows.length === 1) {
          await client.query(
            `UPDATE public.account SET password = $1, "updatedAt" = NOW()
             WHERE id = $2`,
            [hash, credential.rows[0].id],
          )
        } else {
          await client.query(
            `INSERT INTO public.account
             (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
             VALUES ($1, $2, 'credential', $2, $3, NOW(), NOW())`,
            [randomUUID(), userId, hash],
          )
        }
        await client.query('COMMIT')
        console.info('[Customer password enrollment]', {
          customerId: data.customerId,
          platformUserId: session.user.id,
        })
        return { success: true }
      } catch (error) {
        await client.query('ROLLBACK')
        throw error
      } finally {
        client.release()
      }
    } finally {
      await db.end()
    }
  })
