import 'server-only'
import { createClient } from '../supabase/server'
import { getCurrentUser } from './auth'
import type { Database } from '../types/database'
import type { SettingsFormValues } from '../schemas/settings'

export async function getSettings() {
  const user = await getCurrentUser()
  const supabase = await createClient()

  let { data: settings } = await supabase
    .from('settings')
    .select('*')
    .eq('user_id', user.id)
    .single()

  // Se não existir, criar as configurações padrão (acontece no primeiro login)
  if (!settings) {
    const { data: newSettings, error } = await supabase
      .from('settings')
      .insert({
        user_id: user.id,
        plr_enabled: false,
        nf_enabled: false,
        pro_labore_amount: 1700.00,
        nf_tax_rate: 0.0600,
        inss_rate: 0.1100,
      })
      .select()
      .single()

    if (error) throw new Error('Falha ao inicializar configurações')
    settings = newSettings
  }

  return settings
}

export async function updateSettings(data: SettingsFormValues) {
  const user = await getCurrentUser()
  const supabase = await createClient()

  const { error } = await supabase
    .from('settings')
    .update({
      plr_enabled: data.plr_enabled,
      nf_enabled: data.nf_enabled,
      pro_labore_amount: data.pro_labore_amount,
      nf_tax_rate: data.nf_tax_rate,
      inss_rate: data.inss_rate,
    })
    .eq('user_id', user.id)

  if (error) {
    throw new Error('Erro ao atualizar configurações')
  }
}
