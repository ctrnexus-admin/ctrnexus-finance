'use client'

import { formatCurrency, formatDate } from '@/lib/utils/format'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Trash2, Edit, Pencil, ChevronLeft, ChevronRight } from 'lucide-react'
import { deleteTransactionAction, deleteBulkTransactionsAction, createTransactionAction } from '@/app/actions/transactions'
import { toast } from 'sonner'
import { useTransition, useState } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper
} from '@tanstack/react-table'
import { TransactionForm } from '@/components/forms/transaction-form'

interface TransactionTableProps {
  transactions: any[]
  participants: { id: string, name: string }[]
  categories?: { id: string, name: string }[]
}

const columnHelper = createColumnHelper<any>()

export function TransactionTable({ transactions, participants, categories }: TransactionTableProps) {
  const [isPending, startTransition] = useTransition()
  const [rowSelection, setRowSelection] = useState({})

  const handleDelete = (id: string) => {
    startTransition(async () => {
      const res = await deleteTransactionAction(id)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success('Excluído com sucesso')
        setRowSelection({})
      }
    })
  }

  const handleBulkDelete = () => {
    const selectedIds = Object.keys(rowSelection)
      .filter((index) => rowSelection[index as keyof typeof rowSelection])
      .map(index => transactions[parseInt(index)].id)
      
    if (selectedIds.length === 0) return

    startTransition(async () => {
      const res = await deleteBulkTransactionsAction(selectedIds)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success('Lançamentos excluídos com sucesso')
        setRowSelection({})
      }
    })
  }

  const handleIgnoreVirtual = (tx: any) => {
    startTransition(async () => {
      const res = await createTransactionAction({
        date: tx.date.split('T')[0],
        type: 'despesa',
        amount: 0,
        description: 'Cancelado (Prestador sem serviço)',
        participant_id: tx.participant_id,
        category: tx.category || 'Outros'
      })
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success('Despesa virtual cancelada para este mês')
      }
    })
  }

  const getTypeColor = (type: string) => {
    switch(type) {
      case 'receita': return 'bg-success/20 text-success border-success/30'
      case 'despesa': return 'bg-destructive/20 text-destructive border-destructive/30'
      case 'aporte': return 'bg-warning/20 text-warning border-warning/30'
      case 'devolucao_aporte': return 'bg-info/20 text-blue-400 border-blue-400/30'
      case 'imposto_nf':
      case 'inss':
        return 'bg-secondary text-muted-foreground'
      case 'pro_labore':
        return 'bg-accent/20 text-accent-foreground border-accent/30'
      default: return 'bg-secondary text-foreground'
    }
  }

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      receita: 'Receita',
      despesa: 'Despesa',
      aporte: 'Aporte',
      imposto_nf: 'Imposto NF',
      pro_labore: 'Pró-labore',
      inss: 'INSS',
      devolucao_aporte: 'Devolução Aporte'
    }
    return labels[type] || type
  }

  const columns = [
    columnHelper.display({
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          disabled={!!row.original.closing_id || row.original.is_virtual}
        />
      ),
    }),
    columnHelper.accessor('date', {
      header: 'Data',
      cell: info => <span className="whitespace-nowrap">{formatDate(info.getValue())}</span>,
    }),
    columnHelper.accessor('description', {
      header: 'Descrição',
      cell: ({ row }) => {
        const isVirtual = row.original.is_virtual
        return (
          <div className="flex items-center gap-2">
            <span className="font-medium">{row.getValue('description')}</span>
            {isVirtual && <span className="text-[10px] bg-accent text-accent-foreground px-1.5 py-0.5 rounded">Auto</span>}
          </div>
        )
      }
    }),
    columnHelper.accessor('type', {
      header: 'Tipo',
      cell: info => (
        <Badge variant="outline" className={getTypeColor(info.getValue())}>
          {getTypeLabel(info.getValue())}
        </Badge>
      ),
    }),
    columnHelper.accessor('participants.name', {
      header: 'Participante',
      cell: info => <span className="text-muted-foreground">{info.getValue() || '-'}</span>,
    }),
    columnHelper.accessor('amount', {
      header: () => <div className="text-right">Valor</div>,
      cell: info => <div className="text-right font-medium">{formatCurrency(info.getValue())}</div>,
    }),
    columnHelper.display({
      id: 'actions',
      cell: ({ row }) => {
        const tx = row.original
        if (tx.closing_id) return null

        return (
          <div className="flex justify-end gap-2">
            <TransactionForm 
              participants={participants} 
              categories={categories}
              initialData={tx.is_virtual ? { ...tx, id: undefined } : tx}
              trigger={
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Pencil className="h-4 w-4" />
                </Button>
              }
            />
            {tx.is_virtual ? (
              <ConfirmDialog 
                title="Cancelar pagamento deste prestador neste mês?"
                description="Isso criará um registro zerado indicando que ele não prestou serviço no mês, removendo a despesa do cálculo."
                variant="destructive"
                onConfirm={() => handleIgnoreVirtual(tx)}
                trigger={
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    disabled={isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                }
              />
            ) : (
              <ConfirmDialog 
                title="Deseja realmente excluir este lançamento?"
                description="Esta ação não pode ser desfeita."
                variant="destructive"
                onConfirm={() => handleDelete(tx.id)}
                trigger={
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    disabled={isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                }
              />
            )}
          </div>
        )
      },
    }),
  ]

  const table = useReactTable({
    data: transactions,
    columns,
    state: {
      rowSelection,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      }
    }
  })

  const selectedCount = Object.keys(rowSelection).filter(k => rowSelection[k as keyof typeof rowSelection]).length

  if (transactions.length === 0) {
    return (
      <div className="p-8 text-center border rounded-lg bg-card text-muted-foreground">
        Nenhuma transação encontrada neste período.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {selectedCount > 0 && (
        <div className="flex items-center gap-4 bg-muted/50 p-3 rounded-md border">
          <span className="text-sm font-medium">{selectedCount} {selectedCount === 1 ? 'item selecionado' : 'itens selecionados'}</span>
          <ConfirmDialog 
            title={`Deseja realmente excluir ${selectedCount} lançamentos?`}
            description="Esta ação não pode ser desfeita."
            variant="destructive"
            onConfirm={handleBulkDelete}
            trigger={
              <Button 
                variant="destructive" 
                size="sm"
                disabled={isPending}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Excluir Selecionados
              </Button>
            }
          />
        </div>
      )}

      <div className="hidden xl:block border rounded-md bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map(row => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className={row.original.amount === 0 ? "opacity-50 line-through" : ""}
                >
                  {row.getVisibleCells().map(cell => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  Nenhum resultado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* --- MOBILE CARDS --- */}
      <div className="flex items-center justify-between xl:hidden pb-2 px-1">
        <div className="flex items-center gap-2">
          <Checkbox
            id="mobile-select-all"
            checked={table.getIsAllPageRowsSelected()}
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label="Select all"
          />
          <label htmlFor="mobile-select-all" className="text-sm font-medium text-muted-foreground leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            Selecionar todos
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 xl:hidden">
        {table.getRowModel().rows.map(row => {
          const tx = row.original
          return (
            <div key={row.id} className={`p-4 border rounded-xl bg-card shadow-sm flex flex-col gap-3 ${tx.amount === 0 ? 'opacity-50 line-through' : ''}`}>
              <div className="flex justify-between items-start gap-3">
                <div className="flex items-start gap-3">
                  <div className="pt-0.5">
                    <Checkbox
                      checked={row.getIsSelected()}
                      onCheckedChange={(value) => row.toggleSelected(!!value)}
                      aria-label="Select row"
                      disabled={!!tx.closing_id || tx.is_virtual}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">{tx.description}</span>
                      {tx.is_virtual && <span className="text-[10px] bg-accent text-accent-foreground px-1.5 py-0.5 rounded">Auto</span>}
                    </div>
                    <Badge variant="outline" className={`w-fit text-[10px] px-2 py-0 font-medium ${getTypeColor(tx.type)}`}>
                      {getTypeLabel(tx.type)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{formatDate(tx.date)}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold text-sm">{formatCurrency(tx.amount)}</div>
                  {tx.participants?.name && (
                    <div className="text-xs text-muted-foreground mt-1 truncate max-w-[100px] sm:max-w-[150px]">{tx.participants.name}</div>
                  )}
                </div>
              </div>
              
              {!tx.closing_id && (
                <div className="grid grid-cols-2 gap-2 mt-2 pt-4 border-t border-border/50">
                  <TransactionForm 
                    participants={participants} 
                    categories={categories}
                    initialData={tx.is_virtual ? { ...tx, id: undefined } : tx}
                    trigger={
                      <Button variant="outline" className="w-full min-h-[44px]">
                        <Pencil className="h-4 w-4 mr-2" />
                        Editar
                      </Button>
                    }
                  />
                  {tx.is_virtual ? (
                    <ConfirmDialog 
                      title="Cancelar pagamento deste prestador neste mês?"
                      description="Isso criará um registro zerado para remover a despesa."
                      variant="destructive"
                      onConfirm={() => handleIgnoreVirtual(tx)}
                      trigger={
                        <Button 
                          variant="destructive" 
                          className="w-full min-h-[44px]"
                          disabled={isPending}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Excluir
                        </Button>
                      }
                    />
                  ) : (
                    <ConfirmDialog 
                      title="Deseja realmente excluir este lançamento?"
                      description="Esta ação não pode ser desfeita."
                      variant="destructive"
                      onConfirm={() => handleDelete(tx.id)}
                      trigger={
                        <Button 
                          variant="destructive" 
                          className="w-full min-h-[44px]"
                          disabled={isPending}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Excluir
                        </Button>
                      }
                    />
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
      
      {/* Paginação */}
      <div className="flex items-center justify-end space-x-2 py-2">
        <div className="flex-1 text-sm text-muted-foreground">
          Página {table.getState().pagination.pageIndex + 1} de{' '}
          {table.getPageCount()}
        </div>
        <div className="space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Anterior
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Próxima <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  )
}
