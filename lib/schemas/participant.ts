import { z } from 'zod'

export const participantSchema = z.object({
  name: z.string().min(2, { message: 'O nome deve ter pelo menos 2 caracteres.' }),
  relationship_type: z.enum(['socio', 'prestador', 'prestador_externo']),
  participation_percentage: z.coerce.number().min(0).max(100).default(0),
  commission_percentage: z.coerce.number().min(0).max(100).default(0),
  fixed_monthly_amount: z.coerce.number().min(0).default(0),
  receives_pro_labore: z.boolean().default(false),
  active: z.boolean().default(true),
})

export type ParticipantFormValues = z.infer<typeof participantSchema>
