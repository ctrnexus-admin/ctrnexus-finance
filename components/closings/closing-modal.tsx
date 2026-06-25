'use client'

import { useState, useTransition } from 'react'
import { executeClosingAction } from '@/app/actions/closings'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Play, AlertTriangle } from 'lucide-react'
import { formatCurrency, formatMonthYear } from '@/lib/utils/format'

interface ClosingModalProps {
  month: number
  year: number
  preview: any // This should be ClosingPreview type, passed from server
}

import { Switch } from '@/components/ui/switch'

export function ClosingModal({ month, year, preview: initialPreview }: ClosingModalProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  
  const [companyRetentionPercent, setCompanyRetentionPercent] = useState<number>(initialPreview?.company_retention_percent ?? 25)
  const [partnersCoveredDeficit, setPartnersCoveredDeficit] = useState<boolean>(initialPreview?.partners_covered_deficit ?? false)

  // Recalculo Real-time
  const base_divisao = initialPreview?.base_divisao || 0
  const total_despesas = initialPreview?.total_despesas || 0
  const participants_count = initialPreview?.participants_count || 1

  let fatia_empresa = base_divisao * (companyRetentionPercent / 100)
  let fatia_socios = base_divisao - fatia_empresa
  
  // Abatimento de dívidas da empresa simplificado para a UI 
  // (assumindo que a divida_empresa é a diferença inicial entre fatia_empresa e caixa_mes)
  // Mas para não duplicar toda a lógica, podemos apenas olhar para o déficit
  let caixa_mes_empresa = fatia_empresa - total_despesas
  let deficit = 0
  let aportes_necessarios = 0

  if (caixa_mes_empresa < 0) {
    deficit = Math.abs(caixa_mes_empresa)
    if (partnersCoveredDeficit) {
      if (deficit <= fatia_socios) {
        fatia_socios -= deficit
        caixa_mes_empresa = 0
      } else {
        const rombo_extra = deficit - fatia_socios
        fatia_socios = 0
        caixa_mes_empresa = 0
        aportes_necessarios = participants_count > 0 ? rombo_extra / participants_count : 0
      }
    }
  }

  const handleClose = () => {
    startTransition(async () => {
      const res = await executeClosingAction(month, year, companyRetentionPercent, partnersCoveredDeficit)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success('Competência fechada com sucesso!')
        setOpen(false)
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger 
        render={
          <Button size="lg" className="gap-2 shadow-lg hover:shadow-xl transition-shadow bg-primary text-primary-foreground">
            <Play className="w-4 h-4" /> Executar Fechamento
          </Button>
        } 
      />
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Fechamento: {formatMonthYear(month, year)}</DialogTitle>
          <DialogDescription>
            Revise os valores antes de consolidar. Esta ação não pode ser desfeita e irá gerar os lançamentos automáticos no sistema.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="p-4 bg-muted/50 rounded-lg border space-y-4 text-sm">
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Base para Divisão:</span>
              <span className="font-semibold">{formatCurrency(base_divisao)}</span>
            </div>

            {!initialPreview.plr_enabled && (
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label htmlFor="retention" className="text-muted-foreground">% Retenção Empresa:</Label>
                  <div className="flex items-center gap-2 w-32">
                    <Input 
                      id="retention"
                      type="number" 
                      min="0"
                      max="100"
                      step="1"
                      value={companyRetentionPercent}
                      onChange={(e) => setCompanyRetentionPercent(Number(e.target.value) || 0)}
                      className="h-8 text-right"
                    />
                    <span>%</span>
                  </div>
                </div>
              </div>
            )}
            
            {initialPreview.plr_enabled && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">% Retenção Empresa (Via PLR):</span>
                <span className="font-medium text-foreground">{companyRetentionPercent}%</span>
              </div>
            )}

            <div className="flex justify-between">
              <span className="text-muted-foreground">Fatia da Empresa (Antes das Despesas):</span>
              <span className="font-medium text-foreground">{formatCurrency(fatia_empresa)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-muted-foreground">Total Despesas:</span>
              <span className="font-medium text-destructive">- {formatCurrency(total_despesas)}</span>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-border">
              <span className="font-medium">Caixa do Mês (Empresa):</span>
              <span className={`font-bold text-lg ${caixa_mes_empresa >= 0 ? 'text-success' : 'text-destructive'}`}>
                {formatCurrency(caixa_mes_empresa < 0 ? -deficit : caixa_mes_empresa)}
              </span>
            </div>

            {caixa_mes_empresa < 0 || (deficit > 0 && partnersCoveredDeficit) ? (
              <div className="mt-4 p-3 bg-destructive/10 rounded border border-destructive/20 space-y-3">
                <div className="flex items-start gap-2 text-destructive">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div>
                    <strong>Caixa Negativo (Déficit de {formatCurrency(deficit)})</strong><br/>
                    A fatia da empresa não foi suficiente para cobrir as despesas.
                  </div>
                </div>
                
                <div className="flex items-center justify-between border-t border-destructive/10 pt-3">
                  <Label htmlFor="cover-deficit" className="text-destructive font-medium cursor-pointer">
                    Abater prejuízo da fatia dos sócios
                  </Label>
                  <Switch 
                    id="cover-deficit"
                    checked={partnersCoveredDeficit}
                    onCheckedChange={setPartnersCoveredDeficit}
                  />
                </div>

                {!partnersCoveredDeficit && (
                  <p className="text-xs text-destructive/80">
                    O déficit será subtraído do "Caixa Geral" da empresa e as fatias dos sócios não serão afetadas.
                  </p>
                )}
                {partnersCoveredDeficit && aportes_necessarios > 0 && (
                   <p className="text-xs font-semibold text-destructive">
                     A fatia dos sócios zerou! Será gerado um aporte obrigatório de {formatCurrency(aportes_necessarios)} para cada sócio cobrir o restante.
                   </p>
                )}
              </div>
            ) : null}

            <div className="flex justify-between items-center pt-4 border-t border-border mt-4">
              <span className="font-medium text-foreground">Fatia dos Sócios (PLR a Distribuir):</span>
              <span className="font-bold text-success text-lg">{formatCurrency(fatia_socios)}</span>
            </div>

          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
            Cancelar
          </Button>
          <Button onClick={handleClose} disabled={isPending} className="gap-2">
            {isPending ? 'Processando...' : 'Consolidar Competência'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

