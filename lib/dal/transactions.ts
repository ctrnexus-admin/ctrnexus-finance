import 'server-only'
import { createClient } from '../supabase/server'
import { getCurrentUser } from './auth'
import type { TransactionFormValues } from '../schemas/transaction'

export async function getTransactions(month?: number, year?: number) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  let query = supabase
    .from('transactions')
    .select('*, participants(name)')
    .eq('user_id', user.id)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })

  if (month && year) {
    // Calcula o primeiro e último dia do mês
    const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0]
    const endDate = new Date(year, month, 0).toISOString().split('T')[0]
    
    query = query.gte('date', startDate).lte('date', endDate)
  }

  const { data, error } = await query

  if (error) throw new Error('Falha ao carregar transações')
  return data
}

export async function createTransaction(data: TransactionFormValues) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { error } = await supabase
    .from('transactions')
    .insert({
      user_id: user.id,
      ...data,
    })

  if (error) throw new Error('Erro ao criar transação')
}

export async function createTransactions(data: TransactionFormValues[]) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const inserts = data.map(d => ({
    user_id: user.id,
    ...d
  }))

  const { error } = await supabase
    .from('transactions')
    .insert(inserts)

  if (error) throw new Error('Erro ao criar transações')
}

export async function deleteTransaction(id: string) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  // Bloquear deleção de transações geradas automaticamente por fechamento
  const { data: tx } = await supabase
    .from('transactions')
    .select('closing_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (tx?.closing_id) {
    throw new Error('Não é possível excluir transações de um fechamento consolidado.')
  }

  const { error } = await supabase
    .from('transactions')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error('Erro ao excluir transação')
}

export async function updateTransaction(id: string, data: TransactionFormValues) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  // Bloquear edição de transações geradas automaticamente por fechamento
  const { data: tx } = await supabase
    .from('transactions')
    .select('closing_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (tx?.closing_id) {
    throw new Error('Não é possível editar transações de um fechamento consolidado.')
  }

  const { error } = await supabase
    .from('transactions')
    .update({
      ...data,
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error('Erro ao atualizar transação')
}

export async function deleteBulkTransactions(ids: string[]) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  // Identificar se tem alguma transação de fechamento
  const { data: txs } = await supabase
    .from('transactions')
    .select('id, closing_id')
    .in('id', ids)
    .eq('user_id', user.id)

  const hasClosingTx = txs?.some(tx => tx.closing_id !== null)
  
  if (hasClosingTx) {
    throw new Error('Não é possível excluir transações geradas por um fechamento consolidado. Desmarque-as e tente novamente.')
  }

  const { error } = await supabase
    .from('transactions')
    .delete()
    .in('id', ids)
    .eq('user_id', user.id)

  if (error) throw new Error('Erro ao excluir transações selecionadas')
}
