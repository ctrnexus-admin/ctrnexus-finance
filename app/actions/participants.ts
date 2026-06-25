'use server'

import {
  createParticipant as dalCreateParticipant,
  updateParticipant as dalUpdateParticipant,
  deleteParticipant as dalDeleteParticipant,
} from '@/lib/dal/participants'
import { participantSchema, type ParticipantFormValues } from '@/lib/schemas/participant'
import { revalidatePath } from 'next/cache'

export async function createParticipantAction(data: ParticipantFormValues) {
  try {
    const validatedData = participantSchema.parse(data)
    await dalCreateParticipant(validatedData)
    revalidatePath('/participantes')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao criar participante' }
  }
}

export async function updateParticipantAction(id: string, data: ParticipantFormValues) {
  try {
    const validatedData = participantSchema.parse(data)
    await dalUpdateParticipant(id, validatedData)
    revalidatePath('/participantes')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao atualizar participante' }
  }
}

export async function deleteParticipantAction(id: string) {
  try {
    await dalDeleteParticipant(id)
    revalidatePath('/participantes')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao excluir participante' }
  }
}
