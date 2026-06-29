import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, Profile } from './types'

export async function getProfile(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<Profile | null> {
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .returns<Profile[]>()
    .limit(1)
  return data?.[0] ?? null
}
