import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { getPlatformDb } from './platform-db.server'

// Separate key from customer database credentials. 32 random bytes, hex encoded.
function key(): Buffer {
  const value = process.env.PLATFORM_OIDC_ENCRYPTION_KEY ?? ''
  if (!/^[a-f0-9]{64}$/i.test(value)) throw new Error('Platform OIDC encryption key unavailable')
  return Buffer.from(value, 'hex')
}

function aad(customerId: string): Buffer {
  return Buffer.from(`platform-oidc:${customerId}`)
}

export function encryptOidcSecret(secret: string, customerId: string): string {
  if (!secret) throw new Error('Empty OIDC secret')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  cipher.setAAD(aad(customerId))
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()])
  return ['v1', iv.toString('hex'), cipher.getAuthTag().toString('hex'), ciphertext.toString('hex')].join(':')
}

function decryptOidcSecret(value: string, customerId: string): string {
  const parts = value.split(':')
  if (parts.length !== 4 || parts[0] !== 'v1' || !/^[0-9a-f]{24}$/.test(parts[1]) ||
      !/^[0-9a-f]{32}$/.test(parts[2]) || !/^(?:[0-9a-f]{2})+$/.test(parts[3])) {
    throw new Error('Invalid OIDC credential envelope')
  }
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(parts[1], 'hex'))
  decipher.setAAD(aad(customerId))
  decipher.setAuthTag(Buffer.from(parts[2], 'hex'))
  return Buffer.concat([decipher.update(Buffer.from(parts[3], 'hex')), decipher.final()]).toString('utf8')
}

export async function getCustomerOidcCredentials(customerId: string) {
  const result = await getPlatformDb().query<{
    client_id: string; encrypted_client_secret: string; issuer_url: string; redirect_uri: string
  }>(`SELECT client_id, encrypted_client_secret, issuer_url, redirect_uri
      FROM public.platform_customer_oidc_clients
      WHERE customer_id = $1 AND status = 'active'`, [customerId])
  if (result.rows.length !== 1) return null
  const row = result.rows[0]
  return {
    clientId: row.client_id,
    clientSecret: decryptOidcSecret(row.encrypted_client_secret, customerId),
    discoveryUrl: `${row.issuer_url}/.well-known/openid-configuration`,
    redirectUri: row.redirect_uri,
  }
}
