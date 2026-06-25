'use client'

import { useTransition, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { settingsSchema, type SettingsFormValues } from '@/lib/schemas/settings'
import { updateSettingsAction } from '@/app/actions/settings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Participant } from '@/lib/types/database'

interface SettingsFormProps {
  initialData: SettingsFormValues
  participants?: Participant[]
}

export function SettingsForm({ initialData, participants = [] }: SettingsFormProps) {
  const [isPending, startTransition] = useTransition()

  // Filtramos os participantes elegíveis para a tela de PLR
  const eligibleParticipants = participants.filter(p => p.active && p.relationship_type !== 'prestador_externo')

  // Estado local para gerenciar as porcentagens (apenas para exibição/edição)
  const [plrs, setPlrs] = useState<{ id: string; name: string; percentage: number }[]>(() => {
    return eligibleParticipants.map(p => ({
      id: p.id,
      name: p.name,
      percentage: Number(p.participation_percentage) || 0
    }))
  })

  const { register, handleSubmit, formState: { errors, isDirty }, watch, setValue } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema) as any,
    defaultValues: {
      ...initialData,
      nf_tax_rate: Number((Number(initialData.nf_tax_rate) * 100).toFixed(2)),
      inss_rate: Number((Number(initialData.inss_rate) * 100).toFixed(2)),
    }
  })

  const nfEnabled = watch('nf_enabled')
  const plrEnabled = watch('plr_enabled')

  const totalPlrSum = plrs.reduce((acc, curr) => acc + curr.percentage, 0)
  const companyPercentage = 100 - totalPlrSum
  const isPlrInvalid = plrEnabled && companyPercentage < 10

  const handlePlrChange = (id: string, value: string) => {
    let numValue = Number(value)
    if (numValue < 0) numValue = 0
    if (numValue > 100) numValue = 100
    
    setPlrs(prev => prev.map(p => p.id === id ? { ...p, percentage: numValue } : p))
  }

  const onSubmit = (data: SettingsFormValues) => {
    if (isPlrInvalid) {
      toast.error('A retenção da empresa não pode ser menor que 10%. Ajuste as porcentagens.')
      return
    }

    startTransition(async () => {
      const parsedData = {
        ...data,
        nf_tax_rate: Number(data.nf_tax_rate) / 100,
        inss_rate: Number(data.inss_rate) / 100,
      }

      // Prepara as porcentagens de PLR para salvar (apenas se estiver ativado, embora possamos salvar sempre)
      const plrsToSave = plrEnabled ? plrs.map(p => ({ id: p.id, percentage: p.percentage })) : []

      const res = await updateSettingsAction(parsedData, plrsToSave)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success('Configurações salvas com sucesso!')
      }
    })
  }

  // Verifica se além das configs normais, os plrs foram alterados localmente.
  // Como isDirty só monitora o React Hook Form, o botão de salvar precisa escutar mudanças manuais nas PLRs também.
  const hasPlrChanges = JSON.stringify(plrs) !== JSON.stringify(eligibleParticipants.map(p => ({
    id: p.id,
    name: p.name,
    percentage: Number(p.participation_percentage) || 0
  })))

  const canSave = (isDirty || (plrEnabled && hasPlrChanges)) && !isPending && !isPlrInvalid

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Impostos e Taxas</CardTitle>
          <CardDescription>Configuração de alíquotas aplicáveis ao faturamento.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 border rounded-lg bg-card/50">
            <div className="space-y-0.5">
              <Label>Imposto de Nota Fiscal (NF)</Label>
              <p className="text-sm text-muted-foreground">Reter automaticamente do faturamento?</p>
            </div>
            <Switch 
              checked={nfEnabled} 
              onCheckedChange={(val) => setValue('nf_enabled', val, { shouldDirty: true })} 
            />
          </div>

          {nfEnabled && (
            <div className="space-y-2 max-w-sm">
              <Label>Alíquota NF (%)</Label>
              <Input type="number" step="0.01" {...register('nf_tax_rate')} />
              {errors.nf_tax_rate && <p className="text-sm text-destructive">{errors.nf_tax_rate.message}</p>}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pró-labore e INSS</CardTitle>
          <CardDescription>Valores base para distribuição aos sócios.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2 max-w-sm">
            <Label>Valor Base Pró-labore (R$)</Label>
            <Input type="number" step="0.01" {...register('pro_labore_amount')} />
            <p className="text-xs text-muted-foreground">Valor bruto a ser pago para quem recebe pró-labore.</p>
            {errors.pro_labore_amount && <p className="text-sm text-destructive">{errors.pro_labore_amount.message}</p>}
          </div>

          <div className="space-y-2 max-w-sm">
            <Label>Alíquota INSS (%)</Label>
            <Input type="number" step="0.01" {...register('inss_rate')} />
            <p className="text-xs text-muted-foreground">Desconto aplicado sobre o valor do pró-labore (pago pela empresa).</p>
            {errors.inss_rate && <p className="text-sm text-destructive">{errors.inss_rate.message}</p>}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Gestão de PLR</CardTitle>
          <CardDescription>Configurações para Participação nos Lucros e Resultados.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 border rounded-lg bg-card/50">
            <div className="space-y-0.5">
              <Label>Ativar PLR Global</Label>
              <p className="text-sm text-muted-foreground">Se desativado, o lucro da empresa é dividido em partes iguais entre os participantes elegíveis. Se ativado, a distribuição usará a porcentagem definida abaixo.</p>
            </div>
            <Switch 
              checked={plrEnabled} 
              onCheckedChange={(val) => setValue('plr_enabled', val, { shouldDirty: true })} 
            />
          </div>

          {plrEnabled && (
            <div className="space-y-4 p-4 border rounded-lg">
              <h4 className="text-sm font-medium">Porcentagens de Participação</h4>
              
              <div className="space-y-3">
                {plrs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum participante elegível encontrado.</p>
                ) : (
                  plrs.map(p => (
                    <div key={p.id} className="flex items-center justify-between gap-4">
                      <Label className="font-normal">{p.name}</Label>
                      <div className="flex items-center gap-2 max-w-[120px]">
                        <Input 
                          type="number" 
                          step="0.01" 
                          min="0" 
                          max="100" 
                          value={p.percentage === 0 ? '' : p.percentage} 
                          onChange={(e) => handlePlrChange(p.id, e.target.value)}
                        />
                        <span className="text-sm text-muted-foreground">%</span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 mt-4 border-t space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Soma dos Sócios:</span>
                  <span className="font-medium">{totalPlrSum.toFixed(2)}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Retenção da Empresa:</span>
                  <span className={`font-medium ${companyPercentage < 10 ? 'text-destructive' : 'text-emerald-500'}`}>
                    {companyPercentage.toFixed(2)}%
                  </span>
                </div>
                {companyPercentage < 10 && (
                  <p className="text-xs text-destructive mt-1">A retenção da empresa nunca pode ser menor que 10%.</p>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={!canSave}>
          {isPending ? 'Salvando...' : 'Salvar Alterações'}
        </Button>
      </div>
    </form>
  )
}
