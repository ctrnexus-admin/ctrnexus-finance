import { getDashboardMetrics } from '@/lib/dal/dashboard'
import { getTransactions } from '@/lib/dal/transactions'
import { getParticipants } from '@/lib/dal/participants'
import { getSettings } from '@/lib/dal/settings'
import { getClosings } from '@/lib/dal/closings'
import { getCategories } from '@/lib/dal/categories'
import { calculateClosingPreview } from '@/lib/utils/calculations'
import { SummaryCards } from '@/components/dashboard/summary-cards'
import { TransactionTable } from '@/components/dashboard/transaction-table'
import { MonthFilter } from '@/components/dashboard/month-filter'
import { TransactionForm } from '@/components/forms/transaction-form'
import { DynamicPreview } from '@/components/dashboard/dynamic-preview'
import { IncomeExpenseChart } from '@/components/dashboard/income-expense-chart'
import { ExpenseCategoryChart } from '@/components/dashboard/expense-category-chart'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/dal/auth'
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

export const dynamic = 'force-dynamic'

export default async function DashboardPage(props: { searchParams: Promise<{ month?: string, year?: string }> }) {
  const searchParams = await props.searchParams
  const today = new Date()
  const month = searchParams.month ? parseInt(searchParams.month) : today.getMonth() + 1
  const year = searchParams.year ? parseInt(searchParams.year) : today.getFullYear()

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">Planilha Financeira</h1>
        <MonthFilter currentMonth={month} currentYear={year} />
      </div>

      <Suspense key={`${month}-${year}`} fallback={<DashboardSkeleton />}>
        <DashboardContent month={month} year={year} />
      </Suspense>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="w-full">
      {/* Fake TabsList */}
      <div className="w-full md:w-auto inline-grid grid-cols-3 bg-muted/50 p-1 rounded-xl mb-6">
        <Skeleton className="h-8 md:h-10 rounded-lg" />
        <Skeleton className="h-8 md:h-10 rounded-lg bg-transparent" />
        <Skeleton className="h-8 md:h-10 rounded-lg bg-transparent" />
      </div>
      
      {/* Fake Geral Tab Content */}
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-[120px] w-full rounded-xl" />
          <Skeleton className="h-[120px] w-full rounded-xl" />
          <Skeleton className="h-[120px] w-full rounded-xl" />
          <Skeleton className="h-[120px] w-full rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
           <Skeleton className="h-[350px] lg:col-span-2 w-full rounded-xl" />
           <Skeleton className="h-[350px] w-full rounded-xl" />
        </div>
      </div>
    </div>
  )
}

async function DashboardContent({ month, year }: { month: number, year: number }) {
  // Fetch Data em paralelo
  const [metrics, monthTx, yearTx, participants, settings, closings, categories] = await Promise.all([
    getDashboardMetrics(month, year),
    getTransactions(month, year),
    getTransactions(undefined, year), // Pega todas transações do ano para o chart
    getParticipants(),
    getSettings(),
    getClosings(),
    getCategories()
  ])

  // Filtrar apenas participantes ativos para o form
  const activeParticipants = participants.filter(p => p.active)
  const isCurrentMonthClosed = closings.some(c => c.month === month && c.year === year)

  const user = await getCurrentUser()
  let preview = null
  
  if (monthTx.length > 0) {
    // Buscar todos os aportes historicos para calcular a dívida no preview
    const supabase = await createClient()
    const { data: allAportesTx } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', user.id)
      .in('type', ['aporte', 'devolucao_aporte'])
      
      if (allAportesTx) {
        preview = calculateClosingPreview(monthTx, allAportesTx, participants, settings, 25, false)
      }
    }

  let tableTransactions = monthTx.filter(t => !(t.amount === 0 && t.description.includes('Cancelado')))
  if (preview && !isCurrentMonthClosed) {
    const virtualTxs = preview.generated_transactions
      .filter(gtx => gtx.description.includes('Prestador'))
      .map(gtx => ({
        id: `virtual-${gtx.participant_id}`,
        type: 'despesa' as any,
        amount: gtx.amount,
        description: gtx.description,
        date: new Date().toISOString(),
        participant_id: gtx.participant_id,
        category: 'Comissões / Prestadores',
        user_id: user?.id || '',
        created_at: new Date().toISOString(),
        is_virtual: true
      }))
    tableTransactions = [...tableTransactions, ...virtualTxs]
  }

  return (
    <Tabs defaultValue="visao-geral" className="w-full">
      <TabsList className="w-full md:w-auto grid grid-cols-3 md:inline-grid bg-muted/50 p-1 rounded-xl mb-6">
        <TabsTrigger value="visao-geral" className="rounded-lg text-sm md:text-base md:px-8">Geral</TabsTrigger>
        <TabsTrigger value="simulador" className="rounded-lg text-sm md:text-base md:px-8">Simulador</TabsTrigger>
        <TabsTrigger value="lancamentos" className="rounded-lg text-sm md:text-base md:px-8">Lançamentos</TabsTrigger>
      </TabsList>
      
      <TabsContent value="visao-geral" className="space-y-6 animate-in fade-in-50 duration-500">
        <SummaryCards 
          receitas={metrics.receitas}
          despesas={metrics.despesas}
          caixaAcumulado={metrics.caixaAcumulado}
          aportesPendentes={metrics.aportesPendentes}
        />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <IncomeExpenseChart monthTx={monthTx} yearTx={yearTx} />
          <ExpenseCategoryChart monthTx={monthTx} />
        </div>
      </TabsContent>
      
      <TabsContent value="simulador" className="animate-in fade-in-50 duration-500">
        <DynamicPreview 
          month={month} 
          year={year} 
          initialPreview={preview} 
          isClosed={isCurrentMonthClosed} 
        />
      </TabsContent>
      
      <TabsContent value="lancamentos" className="space-y-4 animate-in fade-in-50 duration-500">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold tracking-tight">Lançamentos do Mês</h2>
          <div className="hidden md:block">
            <TransactionForm participants={activeParticipants} categories={categories} />
          </div>
        </div>
        <TransactionTable transactions={tableTransactions} participants={activeParticipants} categories={categories} />
        
        {/* FAB on Mobile */}
        <div className="fixed bottom-20 right-4 z-50 md:hidden">
          <TransactionForm 
            participants={activeParticipants} 
            categories={categories} 
            trigger={
              <button className="w-14 h-14 bg-accent text-accent-foreground rounded-full flex items-center justify-center shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
              </button>
            }
          />
        </div>
      </TabsContent>
    </Tabs>
  )
}
