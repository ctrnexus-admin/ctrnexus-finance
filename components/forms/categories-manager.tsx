'use client'

import { useState, useTransition } from 'react'
import { createCategoryAction, deleteCategoryAction } from '@/app/actions/categories'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Trash2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'

interface CategoriesManagerProps {
  categories: { id: string, name: string }[]
}

export function CategoriesManager({ categories }: CategoriesManagerProps) {
  const [isPending, startTransition] = useTransition()
  const [newCategory, setNewCategory] = useState('')

  const handleAdd = () => {
    if (!newCategory.trim()) return
    startTransition(async () => {
      const res = await createCategoryAction(newCategory)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success('Categoria adicionada!')
        setNewCategory('')
      }
    })
  }

  const handleDelete = (id: string) => {
    startTransition(async () => {
      const res = await deleteCategoryAction(id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success('Categoria excluída!')
      }
    })
  }

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Categorias de Despesas</CardTitle>
        <CardDescription>
          Gerencie as categorias dinâmicas utilizadas no formulário de lançamentos.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input 
            placeholder="Nova Categoria" 
            value={newCategory} 
            onChange={(e) => setNewCategory(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleAdd() }}
          />
          <Button onClick={handleAdd} disabled={isPending || !newCategory.trim()} className="gap-2 shrink-0">
            <Plus className="w-4 h-4" /> Adicionar
          </Button>
        </div>

        <div className="space-y-2 mt-4">
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground p-4 text-center border rounded-md">
              Nenhuma categoria cadastrada.
            </p>
          ) : (
            <ul className="divide-y border rounded-md">
              {categories.map(c => (
                <li key={c.id} className="flex justify-between items-center p-3 text-sm">
                  <span>{c.name}</span>
                  <ConfirmDialog 
                    title="Deseja realmente excluir esta categoria?"
                    description="Esta ação não pode ser desfeita. Se houver lançamentos usando esta categoria, a exclusão será bloqueada."
                    variant="destructive"
                    onConfirm={() => handleDelete(c.id)}
                    trigger={
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        disabled={isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
