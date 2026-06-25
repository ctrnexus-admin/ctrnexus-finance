'use server'

import { updateSettings as dalUpdateSettings } from '@/lib/dal/settings'
import { updateParticipantsPlr } from '@/lib/dal/participants'
import { settingsSchema, type SettingsFormValues } from '@/lib/schemas/settings'
import { revalidatePath } from 'next/cache'

export async function updateSettingsAction(
  data: SettingsFormValues,
  plrs?: { id: string, percentage: number }[]
) {
  try {
    const validatedData = settingsSchema.parse(data)
    await dalUpdateSettings(validatedData)
    
    if (plrs && plrs.length > 0) {
      await updateParticipantsPlr(plrs)
    }

    revalidatePath('/')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao atualizar configurações' }
  }
}
