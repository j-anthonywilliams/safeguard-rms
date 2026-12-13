import { createFileRoute } from '@tanstack/react-router'
import LegalPage from '@/components/corporate/LegalPage'
export const Route = createFileRoute('/privacy')({
 head: () => ({meta: [{title: 'Privacy Policy | SafeGuard-RMS'}, {name: 'description', content: 'SafeGuard-RMS Privacy Policy'}], links: [{rel: 'canonical', href: 'https://safeguard-rms.com/privacy'}]}),
 component: () => <LegalPage kind="privacy" />,
})
