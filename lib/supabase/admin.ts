import 'server-only'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// Usado ESTRITAMENTE para rotinas atômicas no servidor que precisam bypassar RLS
// como o Fechamento Mensal
export const createAdminClient = () => {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}
