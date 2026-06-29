import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { getProfile } from '@/lib/supabase/queries'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

    const profile = await getProfile(supabase, user.id)
    if (profile?.role !== 'gestor') {
      return NextResponse.json({ error: 'Apenas gestores podem inserir entregas' }, { status: 403 })
    }

    const { deliveries } = await request.json()
    if (!Array.isArray(deliveries) || deliveries.length === 0) {
      return NextResponse.json({ error: 'Nenhuma entrega fornecida' }, { status: 400 })
    }

    // Validate all deliveries belong to this tenant
    const validated = deliveries.filter(
      (d: { tenant_id: string }) => d.tenant_id === profile.tenant_id
    )

    const batchSize = 100
    for (let i = 0; i < validated.length; i += batchSize) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await supabase.from('deliveries').insert(validated.slice(i, i + batchSize) as any)
      if (error) return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ count: validated.length }, { status: 201 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
