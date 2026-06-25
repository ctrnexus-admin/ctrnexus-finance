'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { getCurrentUser } from '@/lib/dal/auth'
import { getSettings } from '@/lib/dal/settings'
import { getParticipants } from '@/lib/dal/participants'
import { calculateClosingPreview } from '@/lib/utils/calculations'
import { revalidatePath } from 'next/cache'

export async function executeClosingAction(
  month: number, 
  year: number, 
  companyRetentionPercent: number = 25,
  partnersCoveredDeficit: boolean = false
) {
  try {
    const user = await getCurrentUser()
    const supabase = createAdminClient() // Bypassa RLS para operações atômicas

    // 1. Verificar se o mês já foi fechado
    const { data: existing } = await supabase
      .from('monthly_closings')
      .select('id')
      .eq('user_id', user.id)
      .eq('month', month)
      .eq('year', year)
      .single()

    if (existing) {
      throw new Error('Esta competência já foi fechada.')
    }

    // 2. Buscar dados necessários
    const settings = await getSettings()
    const participants = await getParticipants()

    const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0]
    const endDate = new Date(year, month, 0).toISOString().split('T')[0]

    const { data: monthTx } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', startDate)
      .lte('date', endDate)

    const { data: allAportesTx } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .in('type', ['aporte', 'devolucao_aporte'])

    if (!monthTx || !allAportesTx) throw new Error('Falha ao carregar transações para cálculo')

    // 3. Executar motor de cálculo
    const preview = calculateClosingPreview(
      monthTx,
      allAportesTx,
      participants,
      settings,
      companyRetentionPercent,
      partnersCoveredDeficit
    )

    // 4. Inserir Fechamento Mensal
    const { data: closing, error: closingError } = await supabase
      .from('monthly_closings')
      .insert({
        user_id: user.id,
        month,
        year,
        company_retention_percent: preview.company_retention_percent,
        partners_covered_deficit: preview.partners_covered_deficit,
        snapshot_data: preview as any,
      })
      .select()
      .single()

    if (closingError) throw new Error('Erro ao salvar o fechamento mensal: ' + closingError.message)

    // 5. Inserir Distribuições
    if (preview.distributions.length > 0) {
      const distributionsData = preview.distributions.map(d => ({
        user_id: user.id,
        closing_id: closing.id,
        participant_id: d.participant_id,
        pro_labore_amount: d.pro_labore_amount,
        distribution_amount: d.distribution_amount,
        return_amount: d.return_amount,
      }))

      const { error: distError } = await supabase.from('distributions').insert(distributionsData)
      if (distError) {
        // Rollback manual simples
        await supabase.from('monthly_closings').delete().eq('id', closing.id)
        throw new Error('Erro ao salvar distribuições.')
      }
    }

    // 6. Inserir Transações Automáticas
    if (preview.generated_transactions.length > 0) {
      // Data do fechamento = último dia do mês
      const closingDate = endDate

      const txData = preview.generated_transactions.map(tx => ({
        user_id: user.id,
        date: closingDate,
        type: tx.type,
        amount: tx.amount,
        description: tx.description,
        participant_id: tx.participant_id || null,
        closing_id: closing.id,
      }))

      const { error: txError } = await supabase.from('transactions').insert(txData)
      if (txError) {
        // Rollback manual simples
        await supabase.from('distributions').delete().eq('closing_id', closing.id)
        await supabase.from('monthly_closings').delete().eq('id', closing.id)
        throw new Error('Erro ao gerar transações automáticas.')
      }
    }

    revalidatePath('/')
    revalidatePath('/fechamentos')
    
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro inesperado durante o fechamento.' }
  }
}

export async function reopenMonthAction(month: number, year: number) {
  try {
    const user = await getCurrentUser()
    const supabase = createAdminClient() // Bypassa RLS para rollback atômico

    const { data: closing, error: fetchError } = await supabase
      .from('monthly_closings')
      .select('id')
      .eq('user_id', user.id)
      .eq('month', month)
      .eq('year', year)
      .single()

    if (fetchError || !closing) {
      throw new Error('Fechamento não encontrado para esta competência.')
    }

    // 1. Deletar transações automáticas geradas
    const { error: txError } = await supabase
      .from('transactions')
      .delete()
      .eq('closing_id', closing.id)
      .eq('user_id', user.id)

    if (txError) throw new Error('Falha ao remover transações de distribuição geradas.')

    // 2. Deletar as distribuições (PLR)
    const { error: distError } = await supabase
      .from('distributions')
      .delete()
      .eq('closing_id', closing.id)
      .eq('user_id', user.id)

    if (distError) throw new Error('Falha ao remover detalhamento de distribuições.')

    // 3. Deletar o registro de fechamento
    const { error: closingError } = await supabase
      .from('monthly_closings')
      .delete()
      .eq('id', closing.id)
      .eq('user_id', user.id)

    if (closingError) throw new Error('Falha ao remover registro do fechamento mensal.')

    revalidatePath('/')
    revalidatePath('/fechamentos')
    
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro inesperado ao reabrir competência.' }
  }
}
