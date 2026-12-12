/**
 * Collapsible SaaS sidebar — OPT-IN (rendered by SharedAppLayout, which the
 * template root does NOT apply by default). Only reach for this when building a
 * SaaS / dashboard app; landing & marketing pages stay full-bleed.
 *
 * Expands to 15rem, collapses to 3rem (icon-only).
 * State is persisted to localStorage. Tooltips appear automatically when collapsed.
 *
 * A native flex-col implementation (shadcn Button/Tooltip primitives) for
 * full layout control — every line is yours to edit.
 */

import React, {
  useState,
  useEffect,
  useCallback,
} from 'react'
import type { ReactNode } from 'react'
import { useRouterState } from '@tanstack/react-router'
import { authClient } from '@/lib/auth-client'
import { getCurrentUserRole } from '@/lib/users.functions'
import { getPlatformNavigationRole } from '@/lib/platform-navigation.functions'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Archive,
  ArrowLeft,
  Building2,
  CalendarDays,
  ClipboardPlus,
  GraduationCap,
  FileCheck2,
  Wallet,
  MessageSquare,
  LayoutDashboard,
  Package,
  PanelLeft,
  Users,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { AccessLevel } from '@/lib/access-control'
import { canManageUsers, PAYROLL_ROLES, RECRUITMENT_ROLES, CUSTOMER_USER_MANAGEMENT_ROLES } from '@/lib/access-control'
import { getDevRole } from '@/lib/dev-accounts'

const SIDEBAR_KEY = 'sidebar_collapsed'

interface NavItemDef {
  href: string
  icon: ReactNode
  label: string
  active?: boolean
  requiresManagement?: boolean
  allowedRoles?: readonly AccessLevel[]
}

const NAV_ITEMS: NavItemDef[] = [
  {
  href: '/app/communications',
  icon: <MessageSquare className="h-4 w-4" />,
  label: 'Comms Center',
  },
  {
    href: '/app',
    icon: <LayoutDashboard className="h-4 w-4" />,
    label: 'Command center',
  },
  {
    href: '/app/incidents',
    icon: <ClipboardPlus className="h-4 w-4" />,
    label: 'Incident reports',
  },
  {
    href: '/app/cases',
    icon: <Archive className="h-4 w-4" />,
    label: 'Case Files',
  },
  {
    href: '/app/equipment',
    icon: <Package className="h-4 w-4" />,
    label: 'Equipment desk',
  },
  {
    href: '/app/evidence',
    icon: <Archive className="h-4 w-4" />,
    label: 'Evidence Log',
  },
  {
    href: '/app/property',
    icon: <Package className="h-4 w-4" />,
    label: 'Property Log',
  },

  {
    href: '/app/payroll-billing',
    icon: <Wallet className="h-4 w-4" />,
    label: 'Payroll & Billing',
    allowedRoles: PAYROLL_ROLES,
  },
  {
    href: '/app/scheduler',
    icon: <CalendarDays className="h-4 w-4" />,
    label: 'Scheduler',
  },
  {
    href: '/app/training',
    icon: <GraduationCap className="h-4 w-4" />,
    label: 'Training Directory',
  },
  {
    href: '/app/recruitment',
    icon: <Users className="h-4 w-4" />,
    label: 'Recruitment Manager',
    allowedRoles: RECRUITMENT_ROLES,
  },
  {
    href: '/app/onboarding',
    icon: <GraduationCap className="h-4 w-4" />,
    label: 'Onboarding',
  },
  {
    href: '/app/administrative-reports',
    icon: <FileCheck2 className="h-4 w-4" />,
    label: 'Administrative Reporting',
  },
  {
    href: '/app/users',
    icon: <Users className="h-4 w-4" />,
    label: 'Customer User Management',
    allowedRoles: CUSTOMER_USER_MANAGEMENT_ROLES,
  },
  {
    href: '/app/organization',
    icon: <Building2 className="h-4 w-4" />,
    label: 'Organization management',
    requiresManagement: true,
  },
]

function NavItem({
  item,
  collapsed,
}: {
  item: NavItemDef
  collapsed: boolean
}) {
  const pathname = useRouterState({ select: state => state.location.pathname })
  const active = item.href.startsWith('/app')
    ? (item.href === '/app' ? pathname === '/app' || pathname === '/app/' : pathname === item.href || pathname.startsWith(item.href + '/'))
    : false

  const link = (
    <a
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-2.5 rounded-md text-sm transition-colors cursor-pointer',
        collapsed
          ? 'justify-center w-8 h-8 mx-auto'
          : 'px-3 py-2 w-full',
        active
          ? 'bg-accent text-foreground font-medium'
          : 'text-muted-foreground hover:bg-accent hover:text-foreground'
      )}
    >
      <span className="shrink-0">{item.icon}</span>
      {!collapsed && <span className="min-w-0 break-words">{item.label}</span>}
    </a>
  )

  if (!collapsed) return link

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">
        {item.label}
      </TooltipContent>
    </Tooltip>
  )
}

export function AppSidebarShell() {
  const [accessLevel, setAccessLevel] =
    useState<AccessLevel>('user')

    const { data: session } = authClient.useSession()

  useEffect(() => {
    const devRole = getDevRole()

    if (devRole) {
      setAccessLevel(devRole)
      return
    }

    if (!session?.user) {
      setAccessLevel('user')
      return
    }

    getCurrentUserRole()
      .then(({ role }) => setAccessLevel(role))
      .catch(() => setAccessLevel('user'))
  }, [session])

  const [platformNavigationRole, setPlatformNavigationRole] = useState<'support' | 'backend' | null>(null)

  useEffect(() => {
    let active = true
    getPlatformNavigationRole()
      .then(({ role }) => { if (active) setPlatformNavigationRole(role) })
      .catch(() => { if (active) setPlatformNavigationRole(null) })
    return () => { active = false }
  }, [session])

  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    if (localStorage.getItem(SIDEBAR_KEY) === 'true') {
      setCollapsed(true)
    }
  }, [])

  const toggle = useCallback(() => {
    setCollapsed((value) => {
      const next = !value
      localStorage.setItem(SIDEBAR_KEY, String(next))
      return next
    })
  }, [])

  return (
    <TooltipProvider delayDuration={0}>
      <div
        className={cn(
          'sticky top-0 flex h-full flex-col bg-background border-r border-border overflow-hidden',
          'transition-[width] duration-200 ease-linear shrink-0',
          collapsed ? 'w-[3rem]' : 'w-[15rem]'
        )}
      >
        {/* Header */}
        <div
          className={cn(
            'flex items-center justify-end shrink-0 border-b border-border h-[44px] px-3',
            collapsed && 'justify-center px-2'
          )}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 shrink-0 text-muted-foreground hover:text-foreground"
                onClick={toggle}
              >
                <PanelLeft
                  className={cn(
                    'h-4 w-4 transition-transform duration-200',
                    collapsed && 'rotate-180'
                  )}
                />
              </Button>
            </TooltipTrigger>

            <TooltipContent side="right">
              {collapsed
                ? 'Expand sidebar'
                : 'Collapse sidebar'}
            </TooltipContent>
          </Tooltip>
        </div>

        {platformNavigationRole && (
          <div className="shrink-0 border-b border-border px-2 py-2">
    <NavItem
      item={{
        href: `${import.meta.env.VITE_PLATFORM_URL ||
          'https://platform.safeguard-rms.com'}/platform-customers`,
        icon: <ArrowLeft className="h-4 w-4" />,
        label: 'Return to Customer Management',
      }}
      collapsed={collapsed}
    />
          </div>
        )}

        {/* Nav */}
        <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2 space-y-0.5">
          {!collapsed && (
            <p className="px-3 pt-1 pb-1 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
              Main
            </p>
          )}

          {NAV_ITEMS
            .filter(
              item =>
                (!item.allowedRoles || item.allowedRoles.includes(accessLevel)) &&
                (!item.requiresManagement || canManageUsers(accessLevel))
            )
            .map(item => (
              <React.Fragment key={`${item.href}-${item.label}`}>
                <NavItem
                  item={item}
                  collapsed={collapsed}
                />
              </React.Fragment>
            ))}
        </div>
 {platformNavigationRole && (
  <div className="shrink-0 border-t border-border px-2 py-3 space-y-1">
    <NavItem
      item={{
        href: `${import.meta.env.VITE_PLATFORM_URL ||
          'https://platform.safeguard-rms.com'}/platform-users`,
        icon: <Users className="h-4 w-4" />,
        label: 'Platform User Management',
      }}
      collapsed={collapsed}
    />
  </div>
)}
      </div>
    </TooltipProvider>
  )
}