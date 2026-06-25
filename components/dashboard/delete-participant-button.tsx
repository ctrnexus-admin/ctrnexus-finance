'use client'

import { Button } from '@/components/ui/button'
import { Trash2 } from 'lucide-react'
import { useTransition } from 'react'
import { toast } from 'sonner'
import { deleteParticipantAction } from '@/app/actions/participants'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

export function DeleteParticipantButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition()

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteParticipantAction(id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success('Participante excluído com sucesso!')
      }
    })
  }

  return (
    <ConfirmDialog 
      title="Tem certeza que deseja excluir este participante?"
      description="Esta ação não pode ser desfeita. Se houver transações vinculadas, a exclusão será bloqueada."
      variant="destructive"
      onConfirm={handleDelete}
      trigger={
        <Button 
          variant="outline"
          className="w-full gap-2 text-destructive border-destructive/20 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30"
          disabled={isPending}
        >
          <Trash2 className="w-4 h-4" /> Excluir
        </Button>
      }
    />
  )
}
