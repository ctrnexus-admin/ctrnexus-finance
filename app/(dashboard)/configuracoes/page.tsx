import { getSettings } from '@/lib/dal/settings'
import { getCategories } from '@/lib/dal/categories'
import { getParticipants } from '@/lib/dal/participants'
import { SettingsForm } from '@/components/forms/settings-form'
import { CategoriesManager } from '@/components/forms/categories-manager'
import { SettingsFormValues } from '@/lib/schemas/settings'

export const dynamic = 'force-dynamic'

export default async function SettingsPage() {
  const [settings, categories, participants] = await Promise.all([
    getSettings(),
    getCategories(),
    getParticipants()
  ])

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Configurações do Sistema</h1>
        <p className="text-muted-foreground mt-1">
          Ajuste as regras de negócio, alíquotas e impostos aplicáveis ao cálculo mensal.
        </p>
      </div>

      <SettingsForm 
        participants={participants}
        initialData={{
          nf_enabled: settings.nf_enabled,
          nf_tax_rate: Number(settings.nf_tax_rate),
          pro_labore_amount: Number(settings.pro_labore_amount),
          inss_rate: Number(settings.inss_rate),
          plr_enabled: settings.plr_enabled
        } as SettingsFormValues} 
      />

      <CategoriesManager categories={categories} />
    </div>
  )
}
