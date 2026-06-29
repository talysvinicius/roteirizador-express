import { createClient, createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { getProfile } from '@/lib/supabase/queries'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

    const gestor = await getProfile(supabase, user.id)

    if (gestor?.role !== 'gestor') {
      return NextResponse.json({ error: 'Apenas gestores podem cadastrar entregadores' }, { status: 403 })
    }

    const body = await request.json()
    const { email, password, full_name, phone, vehicle_plate } = body

    if (!email || !password || !full_name) {
      return NextResponse.json({ error: 'Campos obrigatórios faltando' }, { status: 400 })
    }

    // Use service role to create user without requiring email confirmation
    const serviceSupabase = await createServiceClient()
    const { data: newUser, error: authError } = await serviceSupabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        role: 'entregador',
        full_name,
        phone: phone || null,
        vehicle_plate: vehicle_plate || null,
        tenant_id: gestor.tenant_id,
      },
    })

    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 })
    }

    return NextResponse.json({ id: newUser.user?.id }, { status: 201 })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Erro interno' }, { status: 500 })
  }
}
