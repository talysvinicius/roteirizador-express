import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Calendar, Users } from 'lucide-react'
import { formatDate, statusColors, statusLabels } from '@/lib/utils'
import { AssignDeliveryButton } from '@/components/routes/assign-delivery-button'
import { getProfile } from '@/lib/supabase/queries'

export default async function RotaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const profile = await getProfile(supabase, user.id)
  if (profile?.role !== 'gestor') redirect('/dashboard')

  type DeliveryWithProfile = {
    id: string
    sequence_number: number
    recipient_name: string
    address: string
    city: string
    notes: string | null
    status: string
    assigned_to: string | null
    profiles: { full_name: string } | null
  }
  type SimpleProfile = { id: string; full_name: string }

  const [{ data: routeRows }, { data: deliveries }, { data: entregadores }] = await Promise.all([
    supabase
      .from('routes')
      .select('*')
      .eq('id', id)
      .eq('tenant_id', profile.tenant_id)
      .returns<import('@/lib/supabase/types').Route[]>()
      .limit(1),
    supabase
      .from('deliveries')
      .select('*, profiles(full_name)')
      .eq('route_id', id)
      .order('sequence_number')
      .returns<DeliveryWithProfile[]>(),
    supabase
      .from('profiles')
      .select('id, full_name')
      .eq('tenant_id', profile.tenant_id)
      .eq('role', 'entregador')
      .returns<SimpleProfile[]>(),
  ])

  const route = routeRows?.[0]

  if (!route) notFound()

  const total = deliveries?.length ?? 0
  const delivered = deliveries?.filter((d) => d.status === 'delivered').length ?? 0

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/rotas" className="p-1.5 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 truncate">{route.name}</h1>
          <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDate(route.delivery_date)}
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {total} entregas · {delivered} entregues
            </span>
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-white rounded-xl p-5 border border-gray-200">
        <div className="flex justify-between text-sm text-gray-600 mb-2">
          <span>Progresso geral</span>
          <span>{total > 0 ? Math.round((delivered / total) * 100) : 0}%</span>
        </div>
        <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-green-500 rounded-full transition-all"
            style={{ width: `${total > 0 ? (delivered / total) * 100 : 0}%` }}
          />
        </div>
      </div>

      {/* Delivery list */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Entregas</h2>
          <span className="text-sm text-gray-500">{total} itens</span>
        </div>
        <div className="divide-y divide-gray-100">
          {deliveries?.map((delivery) => (
            <div key={delivery.id} className="px-5 py-4 flex items-start gap-4">
              <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 shrink-0 mt-0.5">
                {delivery.sequence_number}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900">{delivery.recipient_name}</p>
                    <p className="text-sm text-gray-500 truncate">{delivery.address}, {delivery.city}</p>
                    {delivery.notes && (
                      <p className="text-xs text-amber-700 mt-0.5">{delivery.notes}</p>
                    )}
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${statusColors[delivery.status]}`}>
                    {statusLabels[delivery.status]}
                  </span>
                </div>

                <div className="flex items-center gap-3 mt-2">
                  <AssignDeliveryButton
                    deliveryId={delivery.id}
                    currentAssignedTo={delivery.assigned_to}
                    currentAssignedName={(delivery.profiles as { full_name: string } | null)?.full_name ?? null}
                    entregadores={entregadores ?? []}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
