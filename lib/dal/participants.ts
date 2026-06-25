import 'server-only'
import { createClient } from '../supabase/server'
import { getCurrentUser } from './auth'
import type { ParticipantFormValues } from '../schemas/participant'

export async function getParticipants() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('participants')
    .select('*')
    .eq('user_id', user.id)
    .order('name')

  if (error) throw new Error('Falha ao carregar participantes')
  return data
}

export async function createParticipant(data: ParticipantFormValues) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { error } = await supabase
    .from('participants')
    .insert({
      user_id: user.id,
      ...data,
    })

  if (error) throw new Error('Erro ao criar participante')
}

export async function updateParticipant(id: string, data: ParticipantFormValues) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { error } = await supabase
    .from('participants')
    .update(data)
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error('Erro ao atualizar participante')
}

export async function deleteParticipant(id: string) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  // Deleção hard permitida apenas se não houver transações (pela FK, o Supabase bloqueará)
  const { error } = await supabase
    .from('participants')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error('Erro ao excluir participante. Ele pode estar vinculado a transações.')
}

export async function updateParticipantsPlr(plrs: { id: string, percentage: number }[]) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  // Supabase doesn't have an easy bulk update for disparate rows in the JS client without RPC.
  // We can just loop and await, or use Promise.all since the number of participants is small.
  const promises = plrs.map(p => 
    supabase
      .from('participants')
      .update({ participation_percentage: p.percentage })
      .eq('id', p.id)
      .eq('user_id', user.id)
  )

  const results = await Promise.all(promises)
  const hasError = results.some(r => r.error)
  if (hasError) throw new Error('Erro ao atualizar porcentagens de PLR')
}
