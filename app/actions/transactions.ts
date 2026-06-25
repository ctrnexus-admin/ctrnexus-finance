'use server'

import {
  createTransaction as dalCreateTransaction,
  deleteTransaction as dalDeleteTransaction,
  updateTransaction as dalUpdateTransaction,
  deleteBulkTransactions as dalDeleteBulkTransactions
} from '@/lib/dal/transactions'
import { transactionSchema, type TransactionFormValues } from '@/lib/schemas/transaction'
import { revalidatePath } from 'next/cache'

import { getParticipants } from '@/lib/dal/participants'

export async function createTransactionAction(data: TransactionFormValues) {
  try {
    const validatedData = transactionSchema.parse(data)
    
    // Se for aporte sem participante, fazemos o rateio
    if (validatedData.type === 'aporte' && !validatedData.participant_id) {
      const participants = await getParticipants()
      const eligible = participants.filter(p => 
        p.active && 
        (p.relationship_type === 'socio' || p.relationship_type === 'prestador')
      )
      
      if (eligible.length > 0) {
        const amountPerPerson = validatedData.amount / eligible.length
        const txs = eligible.map(p => ({
          ...validatedData,
          amount: amountPerPerson,
          participant_id: p.id,
          description: `${validatedData.description} (${p.name})`
        }))
        
        const { createTransactions } = await import('@/lib/dal/transactions')
        await createTransactions(txs)
        revalidatePath('/')
        return { success: true }
      }
    }

    if (!validatedData.participant_id) {
      validatedData.participant_id = null
    }

    await dalCreateTransaction(validatedData)
    revalidatePath('/')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao criar transação' }
  }
}

export async function deleteTransactionAction(id: string) {
  try {
    await dalDeleteTransaction(id)
    revalidatePath('/')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao excluir transação' }
  }
}

export async function updateTransactionAction(id: string, data: TransactionFormValues) {
  try {
    const validatedData = transactionSchema.parse(data)
    
    // Converte a string vazia para null caso nenhum participante seja selecionado
    if (!validatedData.participant_id) {
      validatedData.participant_id = null
    }

    await dalUpdateTransaction(id, validatedData)
    revalidatePath('/')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao editar transação' }
  }
}

export async function deleteBulkTransactionsAction(ids: string[]) {
  try {
    await dalDeleteBulkTransactions(ids)
    revalidatePath('/')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao excluir transações selecionadas' }
  }
}
