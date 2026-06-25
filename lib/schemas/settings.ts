import { z } from 'zod'

export const settingsSchema = z.object({
  plr_enabled: z.boolean().default(false),
  nf_enabled: z.boolean().default(false),
  pro_labore_amount: z.coerce.number().positive({ message: 'O valor deve ser maior que zero.' }),
  nf_tax_rate: z.coerce.number().min(0).max(1, { message: 'A taxa deve estar entre 0 e 1.' }),
  inss_rate: z.coerce.number().min(0).max(1, { message: 'A taxa deve estar entre 0 e 1.' }),
})

export type SettingsFormValues = z.infer<typeof settingsSchema>
