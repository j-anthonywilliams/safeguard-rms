import { createDecipheriv } from 'node:crypto'

export function decryptCustomerPassword(value: string, customerId: string, role: string): string {
  const key = process.env.CUSTOMER_DB_ENCRYPTION_KEY || ''
  if (!/^[a-f0-9]{64}$/i.test(key)) throw new Error('Customer encryption key unavailable')
  const [version, iv, tag, ciphertext] = value.split(':')
  if (version !== 'v1' || !iv || !tag || !ciphertext) throw new Error('Invalid credential envelope')
  const decipher = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), Buffer.from(iv, 'hex'))
  decipher.setAAD(Buffer.from(`${customerId}:${role}`))
  decipher.setAuthTag(Buffer.from(tag, 'hex'))
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'hex')), decipher.final()]).toString('utf8')
}
