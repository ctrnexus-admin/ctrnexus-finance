'use client'

import { useTransition, useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { transactionSchema, type TransactionFormValues } from '@/lib/schemas/transaction'
import { createTransactionAction, updateTransactionAction } from '@/app/actions/transactions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'

interface TransactionFormProps {
  participants: { id: string, name: string }[]
  categories?: { id: string, name: string }[]
  initialData?: any
  trigger?: React.ReactElement
}

export function TransactionForm({ participants, categories, initialData, trigger }: TransactionFormProps) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()

  const { register, handleSubmit, formState: { errors }, setValue, reset, watch } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema) as any,
    defaultValues: {
      date: initialData?.date || new Date().toISOString().split('T')[0],
      type: initialData?.type || 'receita',
      description: initialData?.description || '',
      amount: initialData?.amount || undefined,
      category: initialData?.category || undefined,
      participant_id: initialData?.participant_id || undefined,
      revenue_source: initialData?.revenue_source || undefined,
    }
  })

  // Reset form when opened with new initialData
  useEffect(() => {
    if (open) {
      reset({
        date: initialData?.date || new Date().toISOString().split('T')[0],
        type: initialData?.type || 'receita',
        description: initialData?.description || '',
        amount: initialData?.amount || undefined,
        category: initialData?.category || undefined,
        participant_id: initialData?.participant_id || undefined,
        revenue_source: initialData?.revenue_source || undefined,
      })
    }
  }, [open, initialData, reset])

  const txType = watch('type')
  const revenueSource = watch('revenue_source')
  const participantId = watch('participant_id')

  const onSubmit = (data: TransactionFormValues) => {
    startTransition(async () => {
      let res
      if (initialData?.id) {
        res = await updateTransactionAction(initialData.id, data)
      } else {
        res = await createTransactionAction(data)
      }
      
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(initialData?.id ? 'Lançamento atualizado!' : 'Lançamento adicionado!')
        setOpen(false)
        reset()
      }
    })
  }

  const defaultTrigger = (
    <Button className="gap-2">
      <Plus className="w-4 h-4" /> Novo Lançamento
    </Button>
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger || defaultTrigger} />
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
           <DialogTitle>{initialData?.id ? 'Editar Lançamento' : 'Novo Lançamento'}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Tipo</Label>
            <Select onValueChange={(val: any) => setValue('type', val)} value={txType}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="receita">Receita</SelectItem>
                <SelectItem value="despesa">Despesa</SelectItem>
                <SelectItem value="aporte">Aporte Voluntário</SelectItem>
              </SelectContent>
            </Select>
            {errors.type && <p className="text-sm text-destructive">{errors.type.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Data</Label>
            <Input type="date" {...register('date')} />
            {errors.date && <p className="text-sm text-destructive">{errors.date.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Descrição</Label>
            <Input placeholder="Ex: Pagamento de cliente" {...register('description')} />
            {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Valor (R$)</Label>
            <Input type="number" step="0.01" placeholder="0,00" {...register('amount', { valueAsNumber: true })} />
            {errors.amount && <p className="text-sm text-destructive">{errors.amount.message}</p>}
          </div>

          {txType === 'despesa' && (
            <div className="space-y-2">
              <Label>Categoria da Despesa</Label>
              <Select onValueChange={(val: any) => setValue('category', val)} value={watch('category') || undefined}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map(c => (
                    <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                  ))}
                  {(!categories || categories.length === 0) && (
                    <SelectItem value="Outros">Outros</SelectItem>
                  )}
                </SelectContent>
              </Select>
              {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
            </div>
          )}

          {txType === 'receita' && (
            <div className="space-y-2">
              <Label>Origem da Receita</Label>
              <Select onValueChange={(val: any) => {
                  setValue('revenue_source', val)
                  if (val !== 'prospeccao_vendedor') {
                    setValue('participant_id', undefined)
                  }
                }} value={revenueSource || undefined}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a origem" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="anuncio">Anúncio</SelectItem>
                  <SelectItem value="prospeccao_vendedor">Prospecção do Vendedor</SelectItem>
                  <SelectItem value="prospeccao_socio">Prospecção do Sócio</SelectItem>
                </SelectContent>
              </Select>
              {errors.revenue_source && <p className="text-sm text-destructive">{errors.revenue_source.message}</p>}
            </div>
          )}

          {((txType === 'despesa') || (txType === 'receita' && revenueSource === 'prospeccao_vendedor')) && participants && participants.length > 0 && (
            <div className="space-y-2">
              <Label>{txType === 'receita' ? 'Vendedor Responsável' : 'Vincular Participante / Prestador'}</Label>
              <Select onValueChange={(val: any) => setValue('participant_id', val === 'none' ? undefined : val)} value={watch('participant_id') || 'none'}>
                <SelectTrigger>
                  <SelectValue placeholder="Sem vínculo" />
                </SelectTrigger>
                <SelectContent>
                  {txType === 'despesa' && <SelectItem value="none">Sem vínculo</SelectItem>}
                  {participants.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.participant_id && <p className="text-sm text-destructive">{errors.participant_id.message}</p>}
            </div>
          )}

          {/* Participante oculto para aportes (rateado pelo servidor) */}

          <div className="pt-4 flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={isPending}>{isPending ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
