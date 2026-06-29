import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { MapPin, Plus, Calendar } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { getProfile } from '@/lib/supabase/queries'

export default async function RotasPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (profile?.role !== 'gestor') redirect('/dashboard')

  type RouteWithCount = import('@/lib/supabase/types').Route & { deliveries: [{ count: number }] }
  const { data: routes } = await supabase
    .from('routes')
    .select('*, deliveries(count)')
    .eq('tenant_id', profile.tenant_id)
    .order('delivery_date', { ascending: false })
    .returns<RouteWithCount[]>()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rotas</h1>
          <p className="text-gray-500 mt-1">{routes?.length ?? 0} rota(s) cadastrada(s)</p>
        </div>
        <Link
          href="/dashboard/rotas/nova"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Importar rota
        </Link>
      </div>

      {!routes || routes.length === 0 ? (
        <div className="bg-white rounded-xl p-12 border border-gray-200 text-center">
          <MapPin className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="font-medium text-gray-700">Nenhuma rota cadastrada</p>
          <p className="text-sm text-gray-500 mt-1 mb-4">Importe uma planilha Excel ou CSV para começar.</p>
          <Link
            href="/dashboard/rotas/nova"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Importar primeira rota
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {routes.map((route) => {
            const deliveryCount = route.deliveries?.[0]?.count ?? 0

            return (
              <Link
                key={route.id}
                href={`/dashboard/rotas/${route.id}`}
                className="flex items-center justify-between p-4 bg-white rounded-xl border border-gray-200 hover:shadow-sm transition-shadow group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                    <MapPin className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 group-hover:text-blue-700 transition-colors">
                      {route.name}
                    </p>
                    <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-0.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(route.delivery_date)}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900">{deliveryCount}</p>
                  <p className="text-xs text-gray-500">entregas</p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
