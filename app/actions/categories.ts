'use server'

import { createCategory as dalCreateCategory, deleteCategory as dalDeleteCategory } from '@/lib/dal/categories'
import { revalidatePath } from 'next/cache'

export async function createCategoryAction(name: string) {
  try {
    if (!name || name.trim().length < 2) {
      return { error: 'O nome da categoria deve ter pelo menos 2 caracteres.' }
    }
    await dalCreateCategory(name.trim())
    revalidatePath('/')
    revalidatePath('/configuracoes')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao criar categoria' }
  }
}

export async function deleteCategoryAction(id: string) {
  try {
    await dalDeleteCategory(id)
    revalidatePath('/')
    revalidatePath('/configuracoes')
    return { success: true }
  } catch (error: any) {
    return { error: error.message || 'Erro ao excluir categoria' }
  }
}
