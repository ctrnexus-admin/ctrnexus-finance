'use client'

import { useState, useTransition } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { formatCurrency } from '@/lib/utils/format'
import { executeClosingAction } from '@/app/actions/closings'
import { toast } from 'sonner'
import { Play, AlertTriangle, ShieldCheck } from 'lucide-react'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface DynamicPreviewProps {
  month: number
  year: number
  initialPreview: any
  isClosed: boolean
}

export function DynamicPreview({ month, year, initialPreview, isClosed }: DynamicPreviewProps) {
  const [isPending, startTransition] = useTransition()
  
  const [companyRetentionPercent, setCompanyRetentionPercent] = useState<number>(initialPreview?.company_retention_percent ?? 25)
  const [partnersCoveredDeficit, setPartnersCoveredDeficit] = useState<boolean>(initialPreview?.partners_covered_deficit ?? false)

  if (!initialPreview) {
    return (
      <Card className="col-span-1 lg:col-span-3">
        <CardContent className="py-8 text-center text-muted-foreground">
          Nenhum lançamento no mês para simular o fechamento.
        </CardContent>
      </Card>
    )
  }

  // Recálculo Real-time
  const base_divisao = initialPreview.base_divisao || 0
  const total_despesas = initialPreview.total_despesas || 0
  const participants_count = initialPreview.participants_count || 1

  let fatia_empresa = base_divisao * (companyRetentionPercent / 100)
  let fatia_socios = base_divisao - fatia_empresa
  
  let caixa_mes_empresa = fatia_empresa - total_despesas
  let deficit = 0
  let aportes_necessarios = 0
  let total_deficit_covered_by_partners = 0

  if (caixa_mes_empresa < 0) {
    deficit = Math.abs(caixa_mes_empresa)
    if (partnersCoveredDeficit) {
      if (deficit <= fatia_socios) {
        total_deficit_covered_by_partners = deficit
        fatia_socios -= deficit
        caixa_mes_empresa = 0
      } else {
        total_deficit_covered_by_partners = fatia_socios
        const rombo_extra = deficit - fatia_socios
        fatia_socios = 0
        caixa_mes_empresa = 0
        aportes_necessarios = participants_count > 0 ? rombo_extra / participants_count : 0
      }
    }
  }

  const handleCloseMonth = () => {
    startTransition(async () => {
      const res = await executeClosingAction(month, year, companyRetentionPercent, partnersCoveredDeficit)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success('Mês fechado com sucesso!')
      }
    })
  }

  return (
    <Card className="col-span-1 lg:col-span-3 border-primary/20 shadow-sm bg-gradient-to-br from-card to-card/50">
      <CardHeader className="pb-3 border-b">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              Simulador de Fechamento do Mês
            </CardTitle>
            <CardDescription>
              {isClosed ? 'Este mês já está consolidado e fechado.' : 'Visualize e ajuste como o caixa será dividido antes de fechar o mês.'}
            </CardDescription>
          </div>
          {!isClosed ? (
            <Button onClick={handleCloseMonth} disabled={isPending} className="gap-2 shrink-0">
              <Play className="w-4 h-4" /> 
              {isPending ? 'Processando...' : 'Fechar o Mês'}
            </Button>
          ) : (
            <ConfirmDialog 
              title="Deseja realmente reabrir o mês?"
              description="Isso apagará todas as transações de distribuição geradas automaticamente (Pró-labore, PLR, Aportes Obrigatórios, etc)."
              variant="destructive"
              onConfirm={() => {
                import('@/app/actions/closings').then(m => {
                  startTransition(async () => {
                    const res = await m.reopenMonthAction(month, year)
                    if (res?.error) toast.error(res.error)
                    else toast.success('Mês reaberto com sucesso!')
                  })
                })
              }}
              trigger={
                <Button variant="destructive" disabled={isPending} className="gap-2 shrink-0">
                  Reabrir Mês
                </Button>
              }
            />
          )}
        </div>
      </CardHeader>
      
      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Coluna 1: Base */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Entradas e Base</h3>
            
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Receitas:</span>
              <span>{formatCurrency(initialPreview.total_receitas)}</span>
            </div>

            <div className="space-y-3 bg-muted/50 p-4 rounded-lg">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground font-medium">Imposto (NF):</span>
                <span className="font-semibold text-destructive">{formatCurrency(initialPreview.imposto_nf)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground font-medium">Pró-labores (Bruto):</span>
                <span className="font-semibold text-destructive">{formatCurrency(initialPreview.total_pro_labore)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground font-medium">INSS Total:</span>
                <span className="font-semibold text-destructive">{formatCurrency(initialPreview.total_inss)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground font-medium">Outras Despesas:</span>
                <span className="font-semibold text-destructive">{formatCurrency(initialPreview.total_despesas)}</span>
              </div>
            </div>

            <div className="flex justify-between items-center font-medium">
              <span>Lucro Bruto:</span>
              <span>{formatCurrency(base_divisao)}</span>
            </div>
          </div>

          {/* Coluna 2: Divisão Empresa */}
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Fatia da Empresa</h3>
            
            {!isClosed ? (
              initialPreview.plr_enabled ? (
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Retenção (Via PLR):</span>
                  <span>{companyRetentionPercent}%</span>
                </div>
              ) : (
                <div className="flex justify-between items-center text-sm">
                  <Label htmlFor="retention" className="text-muted-foreground">Retenção (%):</Label>
                  <div className="flex items-center gap-1 w-24">
                    <Input 
                      id="retention"
                      type="number" 
                      min="0" max="100" step="1"
                      value={companyRetentionPercent}
                      onChange={(e) => setCompanyRetentionPercent(Number(e.target.value) || 0)}
                      className="h-7 text-right px-2"
                    />
                    <span className="text-xs">%</span>
                  </div>
                </div>
              )
            ) : (
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Retenção (%):</span>
                <span>{companyRetentionPercent}%</span>
              </div>
            )}
            
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Valor Retido:</span>
              <span>{formatCurrency(fatia_empresa)}</span>
            </div>
            
            <div className="flex justify-between items-center text-sm border-b pb-2">
              <span className="text-muted-foreground">Despesas Pagas:</span>
              <span className="text-destructive">-{formatCurrency(total_despesas)}</span>
            </div>
            
            <div className="flex justify-between items-center font-bold">
              <span>Caixa da Empresa:</span>
              <span className={caixa_mes_empresa >= 0 ? 'text-success' : 'text-destructive'}>
                {formatCurrency(caixa_mes_empresa < 0 ? -deficit : caixa_mes_empresa)}
              </span>
            </div>
          </div>

          {/* Coluna 3: Alertas e Déficit */}
          <div className="space-y-4 lg:col-span-2">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Regras & Sócios</h3>
            
            <div className="flex justify-between items-center font-bold mb-2">
              <span>Fatia dos Sócios (Líquido a Dividir):</span>
              <span className="text-success text-lg">{formatCurrency(fatia_socios)}</span>
            </div>

            {caixa_mes_empresa < 0 || (deficit > 0 && partnersCoveredDeficit) ? (
              <div className="p-3 bg-destructive/10 rounded-md border border-destructive/20 space-y-3">
                <div className="flex items-start gap-2 text-destructive">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div className="text-sm">
                    <strong>Prejuízo de {formatCurrency(deficit)} na Empresa.</strong><br/>
                    A retenção não foi suficiente para pagar as despesas.
                  </div>
                </div>
                
                {!isClosed && (
                  <div className="flex items-center justify-between border-t border-destructive/10 pt-2">
                    <Label htmlFor="cover-deficit" className="text-destructive text-sm font-medium cursor-pointer">
                      Descontar prejuízo da fatia dos sócios
                    </Label>
                    <Switch 
                      id="cover-deficit"
                      checked={partnersCoveredDeficit}
                      onCheckedChange={setPartnersCoveredDeficit}
                    />
                  </div>
                )}
                
                {partnersCoveredDeficit && aportes_necessarios > 0 && (
                   <p className="text-xs font-semibold text-destructive pt-1">
                     A fatia dos sócios foi zerada! Será gerado um Aporte Obrigatório de {formatCurrency(aportes_necessarios)} por sócio para cobrir o buraco.
                   </p>
                )}
                
                {!partnersCoveredDeficit && (
                  <p className="text-xs text-destructive/80 pt-1">
                    A Dívida da Empresa com os sócios vai aumentar e o lucro continuará intacto.
                  </p>
                )}
              </div>
            ) : (
               <div className="p-3 bg-muted rounded-md border text-sm text-muted-foreground">
                 Tudo certo! As despesas foram pagas com a fatia da empresa e o caixa está positivo. 
                 Nenhum alerta de déficit gerado.
               </div>
            )}
          </div>
        </div>

        {/* Detalhamento Individual (Sempre Visível) */}
        {initialPreview.distributions && initialPreview.distributions.length > 0 && (
          <div className="mt-8 border-t pt-6">
            <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-4">Detalhamento Individual (Previsão)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {initialPreview.distributions.map((dist: any) => {
                const totalPlrPercent = initialPreview.distributions.reduce((sum: number, d: any) => sum + (d.participation_percentage || 0), 0)
                let distribution_amount = 0
                let deficit_discount = 0

                if (initialPreview.plr_enabled) {
                  const proportion = totalPlrPercent > 0 ? (dist.participation_percentage || 0) / totalPlrPercent : 0
                  distribution_amount = fatia_socios > 0 ? fatia_socios * proportion : 0
                  deficit_discount = total_deficit_covered_by_partners > 0 ? total_deficit_covered_by_partners * proportion : 0
                } else {
                  distribution_amount = participants_count > 0 && fatia_socios > 0 ? fatia_socios / participants_count : 0
                  deficit_discount = participants_count > 0 && total_deficit_covered_by_partners > 0 ? total_deficit_covered_by_partners / participants_count : 0
                }

                const totalToReceive = dist.pro_labore_amount + distribution_amount

                return (
                  <div key={dist.participant_id} className="p-4 rounded-lg bg-background border shadow-sm space-y-2 relative">
                    <div className="font-bold text-sm truncate">{dist.name}</div>
                    
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Pró-labore Líquido:</span>
                      <span>{formatCurrency(dist.pro_labore_amount)}</span>
                    </div>
                    
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">Lucro (Fatia):</span>
                      <span className="text-success">+{formatCurrency(distribution_amount + deficit_discount)}</span>
                    </div>
                    
                    {deficit_discount > 0 && (
                      <div className="flex justify-between text-xs text-destructive">
                        <span>Desconto p/ Cobertura:</span>
                        <span>-{formatCurrency(deficit_discount)}</span>
                      </div>
                    )}

                    {aportes_necessarios > 0 && (
                      <div className="flex justify-between text-xs text-destructive font-bold pt-1 mt-1 border-t border-destructive/10">
                        <span>Aporte Exigido:</span>
                        <span>{formatCurrency(aportes_necessarios)}</span>
                      </div>
                    )}
                    
                    {dist.contributed_amount > 0 && (
                      <div className="flex justify-between text-xs text-blue-500 font-bold pt-1">
                        <span>Aporte Realizado:</span>
                        <span>{formatCurrency(dist.contributed_amount)}</span>
                      </div>
                    )}

                    <div className="pt-2 mt-2 border-t flex justify-between font-bold text-sm">
                      <span>Total a Receber:</span>
                      <span>{formatCurrency(totalToReceive)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

      </CardContent>
    </Card>
  )
}
