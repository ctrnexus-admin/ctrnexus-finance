'use client'

import { formatCurrency, formatMonthYear } from '@/lib/utils/format'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ChevronDown, ChevronRight, Download } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { exportToCSV } from '@/lib/utils/csv'

interface ClosingHistoryProps {
  closings: any[]
}

export function ClosingHistory({ closings }: ClosingHistoryProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (closings.length === 0) {
    return (
      <div className="p-8 text-center border rounded-lg bg-card text-muted-foreground mt-6">
        Nenhum fechamento realizado ainda.
      </div>
    )
  }

  const handleExport = (closing: any) => {
    const snap = closing.snapshot_data
    const headers = ['Participante', 'Pró-labore', 'Distribuição PLR', 'Devolução de Aporte', 'Total Recebido']
    const data = snap.distributions.map((d: any) => [
      d.name,
      d.pro_labore_amount,
      d.distribution_amount,
      d.return_amount,
      Number(d.pro_labore_amount) + Number(d.distribution_amount) + Number(d.return_amount)
    ])
    
    // Add summary row
    data.push(['', '', '', '', ''])
    data.push(['MÉTRICAS DO MÊS', '', '', '', ''])
    data.push(['Caixa Operacional', snap.caixa_operacional, '', '', ''])
    data.push(['Imposto NF', snap.imposto_nf, '', '', ''])
    data.push(['Lucro Retido Empresa', snap.company_retained_amount, '', '', ''])
    data.push(['Déficit Gerado', snap.deficit, '', '', ''])

    exportToCSV(`fechamento_${closing.month}_${closing.year}`, headers, data)
  }

  return (
    <div className="space-y-4 mt-6">
      {closings.map((closing) => {
        const snap = closing.snapshot_data
        const isExpanded = expandedId === closing.id

        return (
          <Card key={closing.id} className="overflow-hidden">
            <CardHeader 
              className="flex flex-row items-center justify-between cursor-pointer bg-muted/30 hover:bg-muted/50 transition-colors"
              onClick={() => setExpandedId(isExpanded ? null : closing.id)}
            >
              <div className="flex items-center gap-4">
                {isExpanded ? <ChevronDown className="w-5 h-5 text-muted-foreground" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
                <div>
                  <CardTitle className="text-lg">
                    {formatMonthYear(closing.month, closing.year)}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground font-medium">
                    Fechado em {new Date(closing.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <p className="text-sm text-muted-foreground">Resultado Operacional</p>
                  <p className={`font-bold ${snap.caixa_operacional >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {formatCurrency(snap.caixa_operacional)}
                  </p>
                </div>
                <Badge variant={snap.caixa_operacional >= 0 ? 'default' : 'destructive'} className="ml-2">
                  {snap.caixa_operacional >= 0 ? 'Lucro' : 'Déficit'}
                </Badge>
              </div>
            </CardHeader>
            
            {isExpanded && (
              <CardContent className="pt-6 border-t border-border/50 bg-card/50">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                  <div>
                    <p className="text-sm text-muted-foreground">Receitas</p>
                    <p className="font-semibold">{formatCurrency(snap.total_receitas)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Despesas</p>
                    <p className="font-semibold text-destructive">{formatCurrency(snap.total_despesas)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Impostos (NF + INSS)</p>
                    <p className="font-semibold text-destructive">{formatCurrency(snap.imposto_nf + snap.total_inss)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Retenção da Empresa</p>
                    <p className="font-semibold text-success">{formatCurrency(snap.company_retained_amount)}</p>
                  </div>
                </div>

                <div className="flex justify-between items-center mb-4">
                  <h4 className="font-semibold text-lg">Distribuições por Participante</h4>
                  <Button variant="outline" size="sm" onClick={() => handleExport(closing)} className="gap-2">
                    <Download className="w-4 h-4" /> Exportar CSV
                  </Button>
                </div>

                <div className="border rounded-md overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Nome</TableHead>
                        <TableHead className="text-right">Pró-labore</TableHead>
                        <TableHead className="text-right">PLR (Lucro)</TableHead>
                        <TableHead className="text-right">Aporte Devolvido</TableHead>
                        <TableHead className="text-right font-bold text-foreground">Total Líquido</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {snap.distributions.map((d: any) => {
                        const totalLiquido = Number(d.pro_labore_amount) + Number(d.distribution_amount) + Number(d.return_amount)
                        return (
                          <TableRow key={d.participant_id}>
                            <TableCell className="font-medium">{d.name}</TableCell>
                            <TableCell className="text-right">{formatCurrency(d.pro_labore_amount)}</TableCell>
                            <TableCell className="text-right text-success">{formatCurrency(d.distribution_amount)}</TableCell>
                            <TableCell className="text-right text-info">{formatCurrency(d.return_amount)}</TableCell>
                            <TableCell className="text-right font-bold">{formatCurrency(totalLiquido)}</TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>

                {snap.deficit > 0 && (
                  <div className="mt-6 p-4 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-3">
                    <div className="flex-1">
                      <h4 className="font-semibold text-destructive">Atenção: Houve Déficit neste mês</h4>
                      <p className="text-sm text-destructive/80 mt-1">
                        O caixa operacional ficou negativo em {formatCurrency(snap.deficit)}. 
                        Foi gerado um aporte obrigatório de {formatCurrency(snap.aportes_necessarios)} para cada um dos {snap.participants_count} participantes ativos.
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        )
      })}
    </div>
  )
}
