'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import { formatCurrency } from '@/lib/utils/format'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

interface Transaction {
  id: string
  date: string
  type: string
  amount: number
  [key: string]: any
}

interface IncomeExpenseChartProps {
  monthTx: Transaction[]
  yearTx: Transaction[]
}

export function IncomeExpenseChart({ monthTx, yearTx }: IncomeExpenseChartProps) {
  const [view, setView] = useState<'month' | 'year'>('month')

  // Process data for the selected view
  const processData = () => {
    const dataMap = new Map<string, { name: string, receitas: number, despesas: number }>()

    const txs = view === 'month' ? monthTx : yearTx

    txs.forEach(tx => {
      // Ignore non-relevant types for this chart
      if (tx.type !== 'receita' && tx.type !== 'despesa') return

      let key = ''
      let name = ''

      if (view === 'month') {
        // Group by day (e.g., "01", "15")
        const day = tx.date.split('-')[2]
        key = day
        name = `Dia ${day}`
      } else {
        // Group by month (e.g., "Jan", "Fev")
        const monthNum = tx.date.split('-')[1]
        const dateObj = new Date(2000, parseInt(monthNum) - 1, 1)
        key = monthNum
        name = dateObj.toLocaleDateString('pt-BR', { month: 'short' })
      }

      const existing = dataMap.get(key) || { name, receitas: 0, despesas: 0 }
      
      if (tx.type === 'receita') existing.receitas += tx.amount
      if (tx.type === 'despesa') existing.despesas += tx.amount
        
      dataMap.set(key, existing)
    })

    // Sort by key
    return Array.from(dataMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(entry => entry[1])
  }

  const data = processData()

  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base font-semibold">Faturamento vs Despesas</CardTitle>
        <Tabs value={view} onValueChange={(v: any) => setView(v)}>
          <TabsList className="h-8">
            <TabsTrigger value="month" className="text-xs">Este Mês</TabsTrigger>
            <TabsTrigger value="year" className="text-xs">Anual</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="h-[250px] flex items-center justify-center text-sm text-muted-foreground">
            Sem dados para exibição.
          </div>
        ) : (
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#6b7280' }} 
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#6b7280' }}
                  tickFormatter={(val) => `R$ ${val / 1000}k`}
                />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  formatter={(value: any) => [formatCurrency(value as number), '']}
                  labelStyle={{ color: '#111827', fontWeight: 'bold', marginBottom: '4px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Bar dataKey="receitas" name="Entradas" fill="#22C55E" radius={[4, 4, 0, 0]} activeBar={{ fillOpacity: 1 }} maxBarSize={40} />
                <Bar dataKey="despesas" name="Saídas" fill="#EF4444" radius={[4, 4, 0, 0]} activeBar={{ fillOpacity: 1 }} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
