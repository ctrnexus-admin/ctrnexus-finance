import 'server-only'
import { createClient } from '../supabase/server'
import { getCurrentUser } from './auth'

export async function getCategories() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('expense_categories')
    .select('*')
    .eq('user_id', user.id)
    .order('name', { ascending: true })

  if (error) throw new Error('Falha ao carregar categorias')
  return data
}

export async function createCategory(name: string) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { error } = await supabase
    .from('expense_categories')
    .insert({
      user_id: user.id,
      name,
    })

  if (error) throw new Error('Erro ao criar categoria')
}

export async function deleteCategory(id: string) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { error } = await supabase
    .from('expense_categories')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error('Erro ao excluir categoria')
}
