
import { createFileRoute, redirect } from '@tanstack/react-router'
import { resolveHostname } from '@/lib/hostname.functions'
import CorporateHome from '@/components/corporate/CorporateHome'

export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    const result = await resolveHostname()

    switch (result.type) {
      case 'corporate':
        return

      case 'login':
        throw redirect({ to: '/platform-login' })

      case 'platform':
        throw redirect({ to: '/platform-customers' })

      case 'development':
      case 'customer':
        throw redirect({ to: '/app' })

      case 'customer-unavailable':
        throw redirect({ to: '/customer-unavailable' })

      case 'unknown':
        throw redirect({
          href: 'https://safeguard-rms.com',
          statusCode: 302,
        })
    }
  },

  component: CorporateHome,
})
