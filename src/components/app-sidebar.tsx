'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  Package,
  LayoutDashboard,
  MapPin,
  Users,
  BarChart3,
  LogOut,
  Truck,
  Menu,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import type { Profile } from '@/lib/supabase/types'

type ProfileWithTenant = Profile & { tenants: { name: string } | null }

const gestorLinks = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/rotas', label: 'Rotas', icon: MapPin },
  { href: '/dashboard/entregadores', label: 'Entregadores', icon: Users },
  { href: '/dashboard/relatorios', label: 'Relatórios', icon: BarChart3 },
]

const entregadorLinks = [
  { href: '/dashboard', label: 'Minhas Entregas', icon: Truck },
]

export function AppSidebar({ profile }: { profile: ProfileWithTenant }) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  const links = profile.role === 'gestor' ? gestorLinks : entregadorLinks

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-2 px-4 py-5 border-b border-gray-100">
        <Package className="h-6 w-6 text-blue-600" />
        <span className="font-bold text-gray-900 text-sm">Roteirizador Express</span>
      </div>

      {/* Tenant info */}
      <div className="px-4 py-3 border-b border-gray-100">
        <p className="text-xs text-gray-500 uppercase tracking-wide font-medium">Empresa</p>
        <p className="text-sm font-semibold text-gray-800 mt-0.5 truncate">
          {profile.tenants?.name ?? '—'}
        </p>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-2 py-4 space-y-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
              pathname === href
                ? 'bg-blue-50 text-blue-700'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </Link>
        ))}
      </nav>

      {/* User + logout */}
      <div className="px-4 py-4 border-t border-gray-100">
        <div className="mb-3">
          <p className="text-sm font-medium text-gray-900 truncate">{profile.full_name}</p>
          <p className="text-xs text-gray-500 capitalize">{profile.role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-white border-b border-gray-200 flex items-center justify-between px-4 h-14">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5 text-blue-600" />
          <span className="font-bold text-sm">Roteirizador Express</span>
        </div>
        <button onClick={() => setOpen(!open)} className="p-1 text-gray-600">
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div
          className="lg:hidden fixed inset-0 z-20 bg-black/40"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <aside
        className={cn(
          'lg:hidden fixed top-14 left-0 bottom-0 z-20 w-64 bg-white border-r border-gray-200 transition-transform',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <SidebarContent />
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-gray-200 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile top padding */}
      <div className="lg:hidden h-14 shrink-0" />
    </>
  )
}
