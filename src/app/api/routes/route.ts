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
      return NextResponse.json({ error: 'Apenas gestores podem criar rotas' }, { status: 403 })
    }

    const body = await request.json()
    const { name, delivery_date } = body

    if (!name || !delivery_date) {
      return NextResponse.json({ error: 'Campos obrigatórios faltando' }, { status: 400 })
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: route, error } = await (supabase as any)
      .from('routes')
      .insert({ tenant_id: profile.tenant_id, name, delivery_date, created_by: user.id })
      .select() as { data: import('@/lib/supabase/types').Route[] | null; error: { message: string } | null }

    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    return NextResponse.json(route?.[0], { status: 201 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
