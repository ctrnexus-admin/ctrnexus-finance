'use client'

import { useTransition, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { participantSchema, type ParticipantFormValues } from '@/lib/schemas/participant'
import { createParticipantAction, updateParticipantAction } from '@/app/actions/participants'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toast } from 'sonner'

interface ParticipantFormProps {
  initialData?: ParticipantFormValues & { id: string }
  trigger?: React.ReactElement
  plrEnabled: boolean
}

export function ParticipantForm({ initialData, trigger, plrEnabled }: ParticipantFormProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  const isEditing = !!initialData

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<ParticipantFormValues>({
    resolver: zodResolver(participantSchema) as any,
    defaultValues: initialData || {
      name: '',
      relationship_type: 'socio',
      participation_percentage: 0,
      commission_percentage: 0,
      fixed_monthly_amount: 0,
      receives_pro_labore: false,
      active: true,
    }
  })

  const relType = watch('relationship_type')
  const receivesProLabore = watch('receives_pro_labore')
  const active = watch('active')

  const onSubmit = (data: ParticipantFormValues) => {
    startTransition(async () => {
      let res;
      if (isEditing) {
        res = await updateParticipantAction(initialData.id, data)
      } else {
        res = await createParticipantAction(data)
      }

      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(isEditing ? 'Participante atualizado!' : 'Participante adicionado!')
        setOpen(false)
        if (!isEditing) reset()
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar Participante' : 'Novo Participante'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Nome Completo</Label>
            <Input placeholder="Ex: João Silva" {...register('name')} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Tipo de Relação</Label>
            <Select onValueChange={(val: any) => setValue('relationship_type', val)} value={relType}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="socio">Sócio</SelectItem>
                <SelectItem value="prestador">Prestador com Participação</SelectItem>
                <SelectItem value="prestador_externo">Prestador / Externo</SelectItem>
              </SelectContent>
            </Select>
            {errors.relationship_type && <p className="text-sm text-destructive">{errors.relationship_type.message}</p>}
          </div>

          {/* O campo de PLR foi migrado para a tela de Configurações */}
          {relType === 'prestador_externo' && (
            <>
              <div className="space-y-2">
                <Label>Valor Fixo Mensal (R$)</Label>
                <Input type="number" step="0.01" min="0" placeholder="0.00" {...register('fixed_monthly_amount')} />
                {errors.fixed_monthly_amount && <p className="text-sm text-destructive">{errors.fixed_monthly_amount.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Porcentagem de Comissão (%)</Label>
                <Input type="number" step="0.01" min="0" max="100" placeholder="0.00" {...register('commission_percentage')} />
                <p className="text-xs text-muted-foreground">Comissão sobre as receitas de prospecção do vendedor.</p>
                {errors.commission_percentage && <p className="text-sm text-destructive">{errors.commission_percentage.message}</p>}
              </div>
            </>
          )}

          {relType !== 'prestador_externo' && (
            <div className="flex items-center justify-between p-3 border rounded-lg bg-card/50">
              <div className="space-y-0.5">
                <Label>Recebe Pró-labore?</Label>
                <p className="text-xs text-muted-foreground">Valor fixo mensal definido nas configurações.</p>
              </div>
              <Switch 
                checked={receivesProLabore} 
                onCheckedChange={(val) => setValue('receives_pro_labore', val)} 
              />
            </div>
          )}

          <div className="flex items-center justify-between p-3 border rounded-lg bg-card/50">
            <div className="space-y-0.5">
              <Label>Status</Label>
              <p className="text-xs text-muted-foreground">Desativar remove da distribuição e pró-labore.</p>
            </div>
            <Switch 
              checked={active} 
              onCheckedChange={(val) => setValue('active', val)} 
            />
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={isPending}>{isPending ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
