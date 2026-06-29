import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { GestorDashboard } from '@/components/dashboard/gestor-dashboard'
import { EntregadorDashboard } from '@/components/dashboard/entregador-dashboard'
import type { Profile } from '@/lib/supabase/types'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: rows } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .returns<Profile[]>()
    .limit(1)

  const profile = rows?.[0]
  if (!profile) redirect('/login')

  if (profile.role === 'gestor') {
    return <GestorDashboard profile={profile} />
  }

  return <EntregadorDashboard profile={profile} />
}
