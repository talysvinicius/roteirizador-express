'use client'

import { useState, useTransition } from 'react'
import { UserCheck, ChevronDown } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type Entregador = { id: string; full_name: string }

export function AssignDeliveryButton({
  deliveryId,
  currentAssignedTo,
  currentAssignedName,
  entregadores,
}: {
  deliveryId: string
  currentAssignedTo: string | null
  currentAssignedName: string | null
  entregadores: Entregador[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  async function assign(entregadorId: string | null) {
    setOpen(false)
    const supabase = createClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from('deliveries').update({ assigned_to: entregadorId }).eq('id', deliveryId)

    startTransition(() => router.refresh())
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        disabled={isPending}
        className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-100 hover:bg-gray-200 px-2.5 py-1.5 rounded-lg transition-colors"
      >
        <UserCheck className="h-3.5 w-3.5" />
        {currentAssignedName ? (
          <span className="font-medium">{currentAssignedName}</span>
        ) : (
          <span className="text-gray-400">Sem entregador</span>
        )}
        <ChevronDown className="h-3 w-3" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-full mt-1 z-20 bg-white border border-gray-200 rounded-lg shadow-lg py-1 min-w-40">
            <button
              onClick={() => assign(null)}
              className="w-full px-3 py-1.5 text-left text-sm text-gray-500 hover:bg-gray-50"
            >
              Sem entregador
            </button>
            <div className="h-px bg-gray-100 my-1" />
            {entregadores.map((e) => (
              <button
                key={e.id}
                onClick={() => assign(e.id)}
                className={`w-full px-3 py-1.5 text-left text-sm hover:bg-gray-50 ${
                  e.id === currentAssignedTo ? 'text-blue-600 font-medium' : 'text-gray-700'
                }`}
              >
                {e.full_name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
