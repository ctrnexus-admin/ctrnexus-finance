export function formatCurrency(value: number | string | null | undefined): string {
  if (value === null || value === undefined) return 'R$ 0,00'
  const num = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(num)) return 'R$ 0,00'
  
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(num)
}

export function formatDate(dateString: string): string {
  if (!dateString) return ''
  const date = new Date(dateString)
  // Como as datas vêm em yyyy-mm-dd e a timezone pode deslocar, vamos forçar para UTC ou pegar os componentes exatos
  const [year, month, day] = dateString.split('-')
  if (year && month && day) {
    return `${day}/${month}/${year}`
  }
  return new Intl.DateTimeFormat('pt-BR').format(date)
}

export function formatMonthYear(month: number, year: number): string {
  const date = new Date(year, month - 1, 1)
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(date)
}
