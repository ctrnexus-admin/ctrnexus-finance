import type { Database } from '../types/database'

type Transaction = Database['public']['Tables']['transactions']['Row']
type Participant = Database['public']['Tables']['participants']['Row']
type Settings = Database['public']['Tables']['settings']['Row']

export interface ClosingPreview {
  total_receitas: number
  total_despesas: number
  imposto_nf: number
  total_pro_labore: number
  total_inss: number
  base_divisao: number
  fatia_empresa: number
  fatia_socios: number
  caixa_mes_empresa: number
  deficit: number
  aportes_necessarios: number // Aporte por participante em caso de deficit extra
  total_aportes_recebidos: number
  total_devolucoes: number
  company_retention_percent: number
  partners_covered_deficit: boolean
  participants_count: number
  plr_enabled: boolean
  distributions: {
    participant_id: string
    name: string
    participation_percentage: number
    pro_labore_amount: number
    distribution_amount: number
    return_amount: number
    deficit_discount: number
    contributed_amount: number
  }[]
  generated_transactions: {
    type: Transaction['type'] | 'distribuicao_lucro' | 'pagamento_pro_labore'
    amount: number
    description: string
    participant_id?: string
  }[]
}

export function calculateClosingPreview(
  monthTx: Transaction[],
  allAportesTx: Transaction[],
  participants: Participant[],
  settings: Settings,
  companyRetentionPercent: number = 25,
  partnersCoveredDeficit: boolean = false
): ClosingPreview {
  
  const distributionsMap = new Map<string, ClosingPreview['distributions'][0]>()
  const generated_transactions: ClosingPreview['generated_transactions'] = []

  let total_receitas = 0
  let total_despesas = 0
  let total_aportes_recebidos = 0

  // 1. Somar transações do mês e contribuições por participante
  const monthlyContributionsMap = new Map<string, number>()
  monthTx.forEach(tx => {
    if (tx.type === 'receita') total_receitas += Number(tx.amount)
    if (tx.type === 'despesa') total_despesas += Number(tx.amount)
    if (tx.type === 'aporte') {
      total_aportes_recebidos += Number(tx.amount)
      if (tx.participant_id) {
        monthlyContributionsMap.set(tx.participant_id, (monthlyContributionsMap.get(tx.participant_id) || 0) + Number(tx.amount))
      }
    }
  })

  // 1.5 Despesas Automáticas (Prestador Externo) e Comissão
  participants.forEach(p => {
    if (p.relationship_type === 'prestador_externo' && p.active) {
      
      const hasManualTx = monthTx.some(tx => tx.participant_id === p.id && tx.type === 'despesa')
      
      if (!hasManualTx) {
        // Calcular comissão baseada nas receitas de prospecção do vendedor deste prestador
        const prospeccaoRevenues = monthTx
          .filter(tx => tx.type === 'receita' && (tx as any).revenue_source === 'prospeccao_vendedor' && tx.participant_id === p.id)
          .reduce((sum, tx) => sum + Number(tx.amount), 0)

        const commissionPercent = Number((p as any).commission_percentage || 0)
        const commissionAmount = prospeccaoRevenues * (commissionPercent / 100)
        const fixedAmount = Number(p.fixed_monthly_amount || 0)
        
        const totalAmount = fixedAmount + commissionAmount

        if (totalAmount > 0) {
          total_despesas += totalAmount
          generated_transactions.push({
            type: 'despesa',
            amount: totalAmount,
            description: `Pagamento Prestador (Fixo + Comissão) - ${p.name}`,
            participant_id: p.id
          })
        }
      }
    }
  })

  // 2. Calcular Imposto NF
  const imposto_nf = settings.nf_enabled ? total_receitas * Number(settings.nf_tax_rate) : 0

  // 3. Calcular Pró-labore e INSS (Base)
  let total_pro_labore = 0
  let total_inss = 0
  
  const eligibleParticipants = participants.filter(p => p.active && p.relationship_type !== 'prestador_externo')
  const participants_count = eligibleParticipants.length

  eligibleParticipants.forEach(p => {
    let pro_labore_amount = 0
    let inss_amount = 0

    if (p.receives_pro_labore) {
      if (p.relationship_type === 'socio') {
        const pl = Number(settings.pro_labore_amount)
        const inss = pl * Number(settings.inss_rate)
        pro_labore_amount = pl - inss
        inss_amount = inss
      } else if (p.relationship_type === 'prestador') {
        // Prestador recebe o líquido direto sem INSS
        const pl = Number(settings.pro_labore_amount)
        const inss = pl * Number(settings.inss_rate)
        pro_labore_amount = pl - inss
        inss_amount = 0 
      }

      total_pro_labore += pro_labore_amount
      total_inss += inss_amount

      // Gerar transações de pagamento do pró-labore líquido (Saída)
      generated_transactions.push({
        type: 'pagamento_pro_labore' as any,
        amount: pro_labore_amount,
        description: `Pagamento Pró-labore - ${p.name}`,
        participant_id: p.id
      })
    }

    distributionsMap.set(p.id, {
      participant_id: p.id,
      name: p.name,
      participation_percentage: Number(p.participation_percentage || 0),
      pro_labore_amount,
      distribution_amount: 0,
      return_amount: 0,
      deficit_discount: 0,
      contributed_amount: monthlyContributionsMap.get(p.id) || 0
    })
  })

  if (imposto_nf > 0) {
    generated_transactions.push({
      type: 'imposto_nf',
      amount: imposto_nf,
      description: 'Imposto NF (Mês)',
    })
  }

  if (total_inss > 0) {
    generated_transactions.push({
      type: 'inss',
      amount: total_inss,
      description: 'INSS (Mês)',
    })
  }

  // 4. Base para Divisão
  let base_divisao = total_receitas - imposto_nf - total_inss - total_pro_labore

  // 5. Rateio Inicial
  let totalPlrPercent = 0
  if (settings.plr_enabled) {
    eligibleParticipants.forEach(p => {
      totalPlrPercent += Number(p.participation_percentage) || 0
    })
    if (totalPlrPercent > 90) totalPlrPercent = 90 // Garante retenção mínima de 10%
    companyRetentionPercent = 100 - totalPlrPercent
  }

  let fatia_empresa = base_divisao * (companyRetentionPercent / 100)
  let fatia_socios = base_divisao - fatia_empresa

  // 6. Devolução de Aportes (Paga pela Fatia da Empresa)
  let total_devolucoes = 0
  let total_aportes_historicos = 0
  let total_devolucoes_historicas = 0
  
  allAportesTx.forEach(tx => {
    if (tx.type === 'aporte') total_aportes_historicos += Number(tx.amount)
    if (tx.type === 'devolucao_aporte') total_devolucoes_historicas += Number(tx.amount)
  })

  const divida_empresa = total_aportes_historicos - total_devolucoes_historicas

  if (divida_empresa > 0 && fatia_empresa > 0) {
    const valor_a_devolver = Math.min(divida_empresa, fatia_empresa)
    total_devolucoes = valor_a_devolver
    fatia_empresa -= valor_a_devolver

    const devolucao_por_participante = participants_count > 0 ? valor_a_devolver / participants_count : 0
    eligibleParticipants.forEach(p => {
      const dist = distributionsMap.get(p.id)!
      dist.return_amount = devolucao_por_participante
      
      generated_transactions.push({
        type: 'devolucao_aporte',
        amount: devolucao_por_participante,
        description: `Devolução de Aporte`,
        participant_id: p.id
      })
    })
  }

  // 7. Caixa do Mês (Empresa) e Regra de Déficit
  let caixa_mes_empresa = fatia_empresa - total_despesas
  let deficit = 0
  let aportes_necessarios = 0
  let total_deficit_covered_by_partners = 0

  if (caixa_mes_empresa < 0) {
    deficit = Math.abs(caixa_mes_empresa)
    if (partnersCoveredDeficit) {
      if (deficit <= fatia_socios) {
        // Rombo pago integralmente pela fatia dos sócios
        total_deficit_covered_by_partners = deficit
        fatia_socios -= deficit
        caixa_mes_empresa = 0
      } else {
        // Rombo maior que a fatia: zera a fatia e gera aporte obrigatório
        total_deficit_covered_by_partners = fatia_socios
        const rombo_extra = deficit - fatia_socios
        fatia_socios = 0
        caixa_mes_empresa = 0 // Caixa não fica negativo, pois o aporte entra para zerar
        aportes_necessarios = participants_count > 0 ? rombo_extra / participants_count : 0
        
        eligibleParticipants.forEach(p => {
          generated_transactions.push({
            type: 'aporte',
            amount: aportes_necessarios,
            description: `Aporte Obrigatório - Cobertura de Déficit`,
            participant_id: p.id
          })
        })
      }
    }
  }

  // 8. Distribuir Fatia dos Sócios (PLR) e Descontos de Déficit
  if (settings.plr_enabled) {
    // Distribuição percentual (proporcional à fatia dos sócios e déficit)
    eligibleParticipants.forEach(p => {
      const proportion = totalPlrPercent > 0 ? (Number(p.participation_percentage) || 0) / totalPlrPercent : 0
      const profit_for_participant = fatia_socios > 0 ? fatia_socios * proportion : 0
      const discount_for_participant = total_deficit_covered_by_partners > 0 ? total_deficit_covered_by_partners * proportion : 0
      
      const dist = distributionsMap.get(p.id)!
      dist.distribution_amount = profit_for_participant
      dist.deficit_discount = discount_for_participant
      
      if (profit_for_participant > 0) {
        generated_transactions.push({
          type: 'distribuicao_lucro' as any,
          amount: profit_for_participant,
          description: `Distribuição de Lucro (PLR) - ${p.name}`,
          participant_id: p.id
        })
      }
    })
  } else {
    // Divisão igualitária
    const profit_per_participant = participants_count > 0 && fatia_socios > 0 ? fatia_socios / participants_count : 0
    const discount_per_participant = participants_count > 0 && total_deficit_covered_by_partners > 0 ? total_deficit_covered_by_partners / participants_count : 0
    
    eligibleParticipants.forEach(p => {
      const dist = distributionsMap.get(p.id)!
      dist.distribution_amount = profit_per_participant
      dist.deficit_discount = discount_per_participant
      
      if (profit_per_participant > 0) {
        generated_transactions.push({
          type: 'distribuicao_lucro' as any,
          amount: profit_per_participant,
          description: `Distribuição de Lucro (PLR) - ${p.name}`,
          participant_id: p.id
        })
      }
    })
  }

  return {
    total_receitas,
    total_despesas,
    imposto_nf,
    total_pro_labore,
    total_inss,
    base_divisao,
    fatia_empresa,
    fatia_socios,
    caixa_mes_empresa,
    deficit,
    aportes_necessarios,
    total_aportes_recebidos,
    total_devolucoes,
    company_retention_percent: companyRetentionPercent,
    partners_covered_deficit: partnersCoveredDeficit,
    participants_count,
    plr_enabled: settings.plr_enabled,
    distributions: Array.from(distributionsMap.values()),
    generated_transactions
  }
}

