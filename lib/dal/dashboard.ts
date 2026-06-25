import 'server-only'
import { createClient } from '../supabase/server'
import { getCurrentUser } from './auth'

export async function getDashboardMetrics(month: number, year: number) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  // Calcula o período do mês atual
  const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0]
  const endDate = new Date(year, month, 0).toISOString().split('T')[0]

  // Buscar todas as transações do mês para receitas e despesas
  const { data: monthTx, error: txError } = await supabase
    .from('transactions')
    .select('type, amount')
    .eq('user_id', user.id)
    .gte('date', startDate)
    .lte('date', endDate)

  if (txError) throw new Error('Falha ao carregar métricas (transações do mês)')

  let receitas = 0
  let despesas = 0

  // Consideramos 'receita' como entrada. Despesas manuais = 'despesa'
  // Os lançamentos automáticos de fechamento (imposto_nf, pro_labore, inss) não estarão no dashboard do mês corrente até serem fechados, 
  // mas se estiverem, eles reduzem o caixa, então podem ser vistos como saída.
  monthTx.forEach((tx) => {
    if (tx.type === 'receita') {
      receitas += Number(tx.amount)
    } else if (['despesa', 'imposto_nf', 'pro_labore', 'inss'].includes(tx.type)) {
      despesas += Number(tx.amount)
    }
  })

  // Buscar Caixa Acumulado (Todas as transações até hoje)
  // Como YAGNI, o volume será baixo, podemos somar tudo ou manter uma view.
  // Para MVP, faremos a soma em memória ou via RPC. Faremos em memória por simplicidade.
  const { data: allTx, error: allTxError } = await supabase
    .from('transactions')
    .select('type, amount')
    .eq('user_id', user.id)
    // Se quisermos apenas até a data atual:
    // .lte('date', endDate) 

  if (allTxError) throw new Error('Falha ao carregar métricas globais')

  let caixaAcumulado = 0
  let totalAportes = 0
  let totalDevolvido = 0

  allTx.forEach((tx) => {
    const val = Number(tx.amount)
    if (['receita', 'aporte'].includes(tx.type)) {
      caixaAcumulado += val
    } else {
      // Todas as saídas (despesa, impostos, pro labore, devolucao)
      caixaAcumulado -= val
    }

    if (tx.type === 'aporte') totalAportes += val
    if (tx.type === 'devolucao_aporte') totalDevolvido += val
  })

  const aportesPendentes = totalAportes - totalDevolvido

  return {
    receitas,
    despesas,
    caixaAcumulado,
    aportesPendentes
  }
}
