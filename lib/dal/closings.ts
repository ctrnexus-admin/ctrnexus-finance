import 'server-only'
import { createClient } from '../supabase/server'
import { getCurrentUser } from './auth'

export async function getClosings() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('monthly_closings')
    .select('*')
    .eq('user_id', user.id)
    .order('year', { ascending: false })
    .order('month', { ascending: false })

  if (error) throw new Error('Falha ao carregar fechamentos')
  return data
}

export async function getClosingDistributions(closingId: string) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('distributions')
    .select('*, participants(name)')
    .eq('closing_id', closingId)
    .eq('user_id', user.id)

  if (error) throw new Error('Falha ao carregar distribuições do fechamento')
  return data
}
