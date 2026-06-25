export function exportToCSV(filename: string, headers: string[], data: (string | number)[][]) {
  const BOM = '\uFEFF' // Garante que o Excel abra com UTF-8
  const sep = ';'

  let csvContent = BOM + headers.join(sep) + '\n'

  data.forEach((row) => {
    const formattedRow = row.map((cell) => {
      if (cell === null || cell === undefined) return ''
      let str = String(cell)
      // Se tiver ponto e vírgula, aspas ou quebras de linha, deve ser envolvido em aspas
      if (str.includes(sep) || str.includes('"') || str.includes('\n')) {
        str = str.replace(/"/g, '""')
        return `"${str}"`
      }
      return str
    })
    csvContent += formattedRow.join(sep) + '\n'
  })

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', `${filename}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
