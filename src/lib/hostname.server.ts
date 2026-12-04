
import { getRequestHeaders } from '@tanstack/start-server-core'

export function getRequestHostname(): string {
  const headers = getRequestHeaders()

  const host = headers.get('host')

  if (!host) {
    throw new Error('Request hostname is missing')
  }

  return host
    .split(':')[0]
    .trim()
    .toLowerCase()
}
