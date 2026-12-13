import { createFileRoute } from '@tanstack/react-router'
import LegalPage from '@/components/corporate/LegalPage'
export const Route = createFileRoute('/terms')({
 head: () => ({meta: [{title: 'Terms of Service | SafeGuard-RMS'}, {name: 'description', content: 'SafeGuard-RMS Terms of Service'}], links: [{rel: 'canonical', href: 'https://safeguard-rms.com/terms'}]}),
 component: () => <LegalPage kind="terms" />,
})
