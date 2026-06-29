import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Users, Plus, Phone, Truck } from 'lucide-react'
import type { Profile } from '@/lib/supabase/types'
import { getProfile } from '@/lib/supabase/queries'

export default async function EntregadoresPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const p = await getProfile(supabase, user.id)
  if (p?.role !== 'gestor') redirect('/dashboard')

  const { data: entregadores } = await supabase
    .from('profiles')
    .select('*')
    .eq('tenant_id', p.tenant_id)
    .eq('role', 'entregador')
    .returns<Profile[]>()
    .order('full_name')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Entregadores</h1>
          <p className="text-gray-500 mt-1">{entregadores?.length ?? 0} cadastrado(s)</p>
        </div>
        <Link
          href="/dashboard/entregadores/novo"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Novo entregador
        </Link>
      </div>

      {!entregadores || entregadores.length === 0 ? (
        <div className="bg-white rounded-xl p-12 border border-gray-200 text-center">
          <Users className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="font-medium text-gray-700">Nenhum entregador cadastrado</p>
          <p className="text-sm text-gray-500 mt-1 mb-4">Adicione entregadores para distribuir rotas.</p>
          <Link
            href="/dashboard/entregadores/novo"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Cadastrar primeiro entregador
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {entregadores.map((e) => (
            <div key={e.id} className="bg-white rounded-xl p-5 border border-gray-200 hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm">
                  {e.full_name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate">{e.full_name}</p>
                  <p className="text-xs text-gray-500">Entregador</p>
                </div>
              </div>
              <div className="space-y-1.5 text-sm text-gray-600">
                {e.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-gray-400" />
                    <span>{e.phone}</span>
                  </div>
                )}
                {e.vehicle_plate && (
                  <div className="flex items-center gap-2">
                    <Truck className="h-3.5 w-3.5 text-gray-400" />
                    <span className="font-mono">{e.vehicle_plate}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
