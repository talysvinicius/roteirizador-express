import { createClient } from '@/lib/supabase/server'
import { BarChart3, Package, Truck, Users, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import type { Profile } from '@/lib/supabase/types'

export async function GestorDashboard({ profile }: { profile: Profile }) {
  const supabase = await createClient()

  const today = new Date().toISOString().split('T')[0]

  // Summary stats
  const [
    { count: totalEntregadores },
    { count: totalRoutes },
    { data: todayDeliveries },
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', profile.tenant_id)
      .eq('role', 'entregador'),
    supabase
      .from('routes')
      .select('*', { count: 'exact', head: true })
      .eq('tenant_id', profile.tenant_id),
    supabase
      .from('deliveries')
      .select('status')
      .eq('tenant_id', profile.tenant_id)
      .gte('created_at', today)
      .returns<{ status: string }[]>(),
  ])

  const total = todayDeliveries?.length ?? 0
  const delivered = todayDeliveries?.filter((d) => d.status === 'delivered').length ?? 0
  const pending = todayDeliveries?.filter((d) => d.status === 'pending').length ?? 0
  const inTransit = todayDeliveries?.filter((d) => d.status === 'in_transit').length ?? 0

  const stats = [
    {
      label: 'Entregadores ativos',
      value: totalEntregadores ?? 0,
      icon: Users,
      color: 'bg-blue-50 text-blue-600',
      href: '/dashboard/entregadores',
    },
    {
      label: 'Rotas cadastradas',
      value: totalRoutes ?? 0,
      icon: Package,
      color: 'bg-purple-50 text-purple-600',
      href: '/dashboard/rotas',
    },
    {
      label: 'Entregas hoje',
      value: total,
      icon: Truck,
      color: 'bg-orange-50 text-orange-600',
    },
    {
      label: 'Entregues hoje',
      value: delivered,
      icon: TrendingUp,
      color: 'bg-green-50 text-green-600',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Bom dia, {profile.full_name.split(' ')[0]}!
        </h1>
        <p className="text-gray-500 mt-1">Aqui está o resumo de hoje.</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color, href }) => {
          const card = (
            <div className="bg-white rounded-xl p-5 border border-gray-200 hover:shadow-sm transition-shadow">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-sm text-gray-500 mt-0.5">{label}</p>
            </div>
          )
          return href ? (
            <Link key={label} href={href}>{card}</Link>
          ) : (
            <div key={label}>{card}</div>
          )
        })}
      </div>

      {/* Today's delivery progress */}
      {total > 0 && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Progresso de hoje</h2>
            <span className="text-sm text-gray-500">
              {delivered}/{total} entregas
            </span>
          </div>

          <div className="h-3 bg-gray-100 rounded-full overflow-hidden mb-4">
            <div
              className="h-full bg-green-500 rounded-full transition-all"
              style={{ width: `${total > 0 ? (delivered / total) * 100 : 0}%` }}
            />
          </div>

          <div className="flex gap-6 text-sm">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500" />
              <span className="text-gray-600">Entregues: <strong>{delivered}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              <span className="text-gray-600">Em trânsito: <strong>{inTransit}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-gray-300" />
              <span className="text-gray-600">Pendentes: <strong>{pending}</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          href="/dashboard/rotas/nova"
          className="flex items-center gap-3 p-4 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors"
        >
          <div className="w-9 h-9 bg-white/20 rounded-lg flex items-center justify-center">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-sm">Importar nova rota</p>
            <p className="text-blue-200 text-xs">Upload de planilha Excel/CSV</p>
          </div>
        </Link>

        <Link
          href="/dashboard/entregadores/novo"
          className="flex items-center gap-3 p-4 bg-white border border-gray-200 rounded-xl hover:shadow-sm transition-shadow"
        >
          <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center">
            <Users className="h-5 w-5 text-gray-600" />
          </div>
          <div>
            <p className="font-semibold text-sm text-gray-900">Cadastrar entregador</p>
            <p className="text-gray-500 text-xs">Adicionar à sua equipe</p>
          </div>
        </Link>
      </div>

      {/* BI section header */}
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">Relatórios e BI</h2>
        <Link href="/dashboard/relatorios" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
          <BarChart3 className="h-4 w-4" />
          Ver completo
        </Link>
      </div>
    </div>
  )
}
