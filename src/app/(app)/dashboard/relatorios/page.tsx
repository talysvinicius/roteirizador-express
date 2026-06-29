import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { BarChart3, TrendingUp, Award } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { getProfile } from '@/lib/supabase/queries'

export default async function RelatoriosPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (profile?.role !== 'gestor') redirect('/dashboard')

  // Last 7 days of deliveries with entregador info
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  type DeliveryRow = {
    status: string
    assigned_to: string | null
    delivered_at: string | null
    created_at: string
    profiles: { full_name: string } | null
  }
  const { data: deliveries } = await supabase
    .from('deliveries')
    .select('status, assigned_to, delivered_at, created_at, profiles(full_name)')
    .eq('tenant_id', profile.tenant_id)
    .gte('created_at', sevenDaysAgo.toISOString())
    .returns<DeliveryRow[]>()

  // Ranking por entregador
  const entregadorMap = new Map<string, { name: string; total: number; delivered: number; failed: number }>()

  for (const d of deliveries ?? []) {
    if (!d.assigned_to) continue
    const name = (d.profiles as { full_name: string } | null)?.full_name ?? 'Desconhecido'
    const existing = entregadorMap.get(d.assigned_to) ?? { name, total: 0, delivered: 0, failed: 0 }
    existing.total++
    if (d.status === 'delivered') existing.delivered++
    if (d.status === 'failed') existing.failed++
    entregadorMap.set(d.assigned_to, existing)
  }

  const ranking = Array.from(entregadorMap.values())
    .sort((a, b) => b.delivered - a.delivered)

  // Diário: últimos 7 dias
  const dailyMap = new Map<string, { total: number; delivered: number }>()
  for (const d of deliveries ?? []) {
    const day = d.created_at.split('T')[0]
    const existing = dailyMap.get(day) ?? { total: 0, delivered: 0 }
    existing.total++
    if (d.status === 'delivered') existing.delivered++
    dailyMap.set(day, existing)
  }

  const daily = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, stats]) => ({ date, ...stats }))

  const totalDeliveries = deliveries?.length ?? 0
  const totalDelivered = deliveries?.filter((d) => d.status === 'delivered').length ?? 0
  const deliveryRate = totalDeliveries > 0 ? Math.round((totalDelivered / totalDeliveries) * 100) : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Relatórios & BI</h1>
        <p className="text-gray-500 mt-1">Últimos 7 dias</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total de entregas', value: totalDeliveries, icon: BarChart3, color: 'bg-blue-50 text-blue-600' },
          { label: 'Entregues', value: totalDelivered, icon: TrendingUp, color: 'bg-green-50 text-green-600' },
          { label: 'Taxa de entrega', value: `${deliveryRate}%`, icon: Award, color: 'bg-purple-50 text-purple-600' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl p-5 border border-gray-200">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-sm text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Daily breakdown */}
      {daily.length > 0 && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="font-semibold text-gray-900 mb-4">Por dia</h2>
          <div className="space-y-3">
            {daily.map(({ date, total, delivered }) => (
              <div key={date}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-gray-700 font-medium">{formatDate(date)}</span>
                  <span className="text-gray-500">{delivered}/{total}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-500 rounded-full"
                    style={{ width: `${total > 0 ? (delivered / total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ranking */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Ranking de entregadores</h2>
        </div>
        {ranking.length === 0 ? (
          <div className="px-5 py-10 text-center text-gray-500 text-sm">
            Nenhum dado disponível ainda.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {ranking.map((e, idx) => (
              <div key={e.name} className="px-5 py-4 flex items-center gap-4">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  idx === 0 ? 'bg-yellow-100 text-yellow-700' :
                  idx === 1 ? 'bg-gray-100 text-gray-600' :
                  idx === 2 ? 'bg-orange-100 text-orange-700' :
                  'bg-gray-50 text-gray-500'
                }`}>
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">{e.name}</p>
                  <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                    <span>{e.delivered} entregues</span>
                    <span>{e.failed} falhas</span>
                    <span>{e.total} total</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-900">
                    {e.total > 0 ? Math.round((e.delivered / e.total) * 100) : 0}%
                  </p>
                  <p className="text-xs text-gray-500">taxa</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
