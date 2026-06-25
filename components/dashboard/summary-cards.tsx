import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/format'
import { ArrowDownIcon, ArrowUpIcon, Wallet, PiggyBank } from 'lucide-react'

interface SummaryCardsProps {
  receitas: number
  despesas: number
  caixaAcumulado: number
  aportesPendentes: number
}

export function SummaryCards({ receitas, despesas, caixaAcumulado, aportesPendentes }: SummaryCardsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base font-medium text-muted-foreground">Caixa da Empresa</CardTitle>
          <Wallet className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">{formatCurrency(caixaAcumulado)}</div>
          <p className="text-sm text-muted-foreground mt-1">Saldo atual bancário</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base font-medium text-muted-foreground">Entradas (Mês)</CardTitle>
          <ArrowUpIcon className="h-5 w-5 text-success" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-success">{formatCurrency(receitas)}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base font-medium text-muted-foreground">Saídas (Mês)</CardTitle>
          <ArrowDownIcon className="h-5 w-5 text-destructive" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-destructive">{formatCurrency(despesas)}</div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-base font-medium text-muted-foreground">Dívida com Sócios</CardTitle>
          <PiggyBank className="h-5 w-5 text-warning" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-warning">{formatCurrency(aportesPendentes)}</div>
          <p className="text-sm text-muted-foreground mt-1">Aportes a devolver</p>
        </CardContent>
      </Card>
    </div>
  )
}
