import { z } from 'zod'

export const transactionSchema = z.object({
  date: z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: 'Data inválida.',
  }),
  type: z.enum([
    'receita',
    'despesa',
    'aporte',
    'imposto_nf',
    'pro_labore',
    'inss',
    'devolucao_aporte'
  ]),
  amount: z.coerce.number().min(0, { message: 'O valor não pode ser negativo.' }),
  description: z.string().min(2, { message: 'A descrição deve ter pelo menos 2 caracteres.' }),
  participant_id: z.string().uuid().optional().nullable(),
  category: z.string().optional().nullable(),
  revenue_source: z.enum(['anuncio', 'prospeccao_vendedor', 'prospeccao_socio']).optional().nullable(),
}).superRefine((data, ctx) => {
  if (data.type === 'despesa' && !data.category) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'A categoria é obrigatória para despesas.',
      path: ['category'],
    });
  }
  if (data.type === 'receita') {
    if (!data.revenue_source) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'A origem da receita é obrigatória.',
        path: ['revenue_source'],
      });
    }
    if (data.revenue_source === 'prospeccao_vendedor' && !data.participant_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Selecione o vendedor responsável.',
        path: ['participant_id'],
      });
    }
  }
})

export type TransactionFormValues = z.infer<typeof transactionSchema>
