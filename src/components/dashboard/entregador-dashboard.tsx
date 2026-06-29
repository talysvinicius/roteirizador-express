import { createClient } from '@/lib/supabase/server'
import { CheckCircle2, Clock, XCircle, Navigation } from 'lucide-react'
import { statusColors, statusLabels } from '@/lib/utils'
import type { Profile } from '@/lib/supabase/types'

export async function EntregadorDashboard({ profile }: { profile: Profile }) {
  const supabase = await createClient()

  const today = new Date().toISOString().split('T')[0]

  type DeliveryRow = import('@/lib/supabase/types').Delivery & {
    routes: { name: string; delivery_date: string } | null
  }
  const { data: deliveries } = await supabase
    .from('deliveries')
    .select('*, routes(name, delivery_date)')
    .eq('assigned_to', profile.id)
    .gte('created_at', today)
    .order('sequence_number')
    .returns<DeliveryRow[]>()

  const total = deliveries?.length ?? 0
  const delivered = deliveries?.filter((d) => d.status === 'delivered').length ?? 0
  const pending = deliveries?.filter((d) => d.status === 'pending').length ?? 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Olá, {profile.full_name.split(' ')[0]}!
        </h1>
        <p className="text-gray-500 mt-1">Suas entregas de hoje.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total', value: total, icon: Clock, color: 'text-gray-600 bg-gray-50' },
          { label: 'Entregues', value: delivered, icon: CheckCircle2, color: 'text-green-600 bg-green-50' },
          { label: 'Pendentes', value: pending, icon: XCircle, color: 'text-orange-600 bg-orange-50' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-xl p-4 border border-gray-200 text-center">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center mx-auto mb-2 ${color}`}>
              <Icon className="h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Progress */}
      {total > 0 && (
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Progresso</span>
            <span>{total > 0 ? Math.round((delivered / total) * 100) : 0}%</span>
          </div>
          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all"
              style={{ width: `${total > 0 ? (delivered / total) * 100 : 0}%` }}
            />
          </div>
        </div>
      )}

      {/* Delivery list */}
      <div className="space-y-3">
        {!deliveries || deliveries.length === 0 ? (
          <div className="bg-white rounded-xl p-8 border border-gray-200 text-center">
            <CheckCircle2 className="h-10 w-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">Nenhuma entrega atribuída hoje</p>
            <p className="text-gray-400 text-sm mt-1">Aguarde seu gestor distribuir as rotas.</p>
          </div>
        ) : (
          deliveries.map((delivery) => (
            <div
              key={delivery.id}
              className="bg-white rounded-xl p-4 border border-gray-200"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-bold shrink-0">
                    {delivery.sequence_number}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 truncate">{delivery.recipient_name}</p>
                    <p className="text-sm text-gray-500 truncate">{delivery.address}, {delivery.city}</p>
                    {delivery.recipient_phone && (
                      <p className="text-xs text-gray-400 mt-0.5">{delivery.recipient_phone}</p>
                    )}
                    {delivery.notes && (
                      <p className="text-xs text-amber-700 bg-amber-50 rounded px-2 py-0.5 mt-1 inline-block">
                        {delivery.notes}
                      </p>
                    )}
                  </div>
                </div>
                <span className={`text-xs font-medium px-2 py-1 rounded-full shrink-0 ${statusColors[delivery.status]}`}>
                  {statusLabels[delivery.status]}
                </span>
              </div>

              {/* Actions */}
              {delivery.status !== 'delivered' && (
                <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
                  <a
                    href={`https://waze.com/ul?q=${encodeURIComponent(`${delivery.address}, ${delivery.city}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Waze
                  </a>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(`${delivery.address}, ${delivery.city}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-gray-600 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Maps
                  </a>
                  <DeliveryStatusButton deliveryId={delivery.id} status={delivery.status} />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// Placeholder — client component for status update
function DeliveryStatusButton({ deliveryId, status }: { deliveryId: string; status: string }) {
  // This will be a client component in the next iteration
  return null
}
