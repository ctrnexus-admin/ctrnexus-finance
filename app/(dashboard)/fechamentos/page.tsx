import { getClosings } from '@/lib/dal/closings'
import { getTransactions } from '@/lib/dal/transactions'
import { getParticipants } from '@/lib/dal/participants'
import { getSettings } from '@/lib/dal/settings'
import { calculateClosingPreview } from '@/lib/utils/calculations'
import { ClosingHistory } from '@/components/closings/closing-history'
import { ClosingModal } from '@/components/closings/closing-modal'

export const dynamic = 'force-dynamic'

export default async function ClosingsPage() {
  const [closings, settings, participants] = await Promise.all([
    getClosings(),
    getSettings(),
    getParticipants()
  ])

  // Identificar mês atual
  const today = new Date()
  const currentMonth = today.getMonth() + 1
  const currentYear = today.getFullYear()

  // Verificar se o mês atual já foi fechado
  const isCurrentMonthClosed = closings.some(c => c.month === currentMonth && c.year === currentYear)

  let preview = null

  if (!isCurrentMonthClosed) {
    // Calcular preview do mês atual
    const startDate = new Date(currentYear, currentMonth - 1, 1).toISOString().split('T')[0]
    const endDate = new Date(currentYear, currentMonth, 0).toISOString().split('T')[0]
    
    // Obter transações do mês e todos os aportes
    const monthTx = await getTransactions(currentMonth, currentYear)
    // Hack rápido no server component: Para pegar todos os aportes, podemos apenas passar a mesma lista caso o mês tenha
    // Mas a DAL getTransactions tem scope de mês se passarmos parâmetros.
    // O certo é a Server Action fazer as buscas para o cálculo e retornar o preview via API/Server Action.
    // Mas podemos buscar direto no Supabase admin ou usar fetch.
    // Para renderizar o preview, faremos a mesma lógica do server action aqui no Server Component!
  }

  // Refactoring: O preview no Server Component precisa buscar TUDO. 
  // Para evitar sobrecarga, podemos delegar a busca de todos os aportes para uma função DAL específica,
  // Ou simplificar e fazer o Client buscar o preview ao abrir o modal (Server Action).
  // Para simplificar o código neste MVP e respeitar Next.js 16 Server Components:
  // Faremos a leitura de tudo via fetch no próprio Server Component.
  const { createClient } = await import('@/lib/supabase/server')
  const { getCurrentUser } = await import('@/lib/dal/auth')
  const user = await getCurrentUser()
  const supabase = await createClient()
  
  if (!isCurrentMonthClosed) {
    const startDate = new Date(currentYear, currentMonth - 1, 1).toISOString().split('T')[0]
    const endDate = new Date(currentYear, currentMonth, 0).toISOString().split('T')[0]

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

    if (monthTx && allAportesTx) {
      preview = calculateClosingPreview(monthTx, allAportesTx, participants, settings, 0)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Fechamentos Mensais</h1>
          <p className="text-muted-foreground mt-1">Consolide os resultados e distribua lucros ou cobre aportes.</p>
        </div>
        
        {!isCurrentMonthClosed && preview && (
          <ClosingModal month={currentMonth} year={currentYear} preview={preview} />
        )}
      </div>

      <ClosingHistory closings={closings} />
    </div>
  )
}
