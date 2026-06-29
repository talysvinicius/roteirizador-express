import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AppSidebar } from '@/components/app-sidebar'
import type { Profile, Tenant } from '@/lib/supabase/types'

type ProfileWithTenant = Profile & { tenants: Tenant | null }

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: rows } = await supabase
    .from('profiles')
    .select('*, tenants(*)')
    .eq('id', user.id)
    .returns<ProfileWithTenant[]>()
    .limit(1)

  const profile = rows?.[0]
  if (!profile) redirect('/login')

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <AppSidebar profile={profile} />
      <main className="flex-1 min-w-0 p-6 lg:p-8">
        {children}
      </main>
    </div>
  )
}
