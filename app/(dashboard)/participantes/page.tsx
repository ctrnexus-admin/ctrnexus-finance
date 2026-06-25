import { getParticipants } from '@/lib/dal/participants'
import { getSettings } from '@/lib/dal/settings'
import { ParticipantForm } from '@/components/forms/participant-form'
import { Button } from '@/components/ui/button'
import { Plus, UserCog } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { DeleteParticipantButton } from '@/components/dashboard/delete-participant-button'

export const dynamic = 'force-dynamic'

export default async function ParticipantsPage() {
  const participants = await getParticipants()
  const settings = await getSettings()

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Participantes</h1>
          <p className="text-muted-foreground mt-1">Gerencie sócios e prestadores elegíveis a pró-labore e PLR.</p>
        </div>
        <ParticipantForm 
          plrEnabled={settings.plr_enabled}
          trigger={
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Novo Participante
            </Button>
          } 
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mt-6">
        {participants.length === 0 ? (
          <div className="col-span-full p-8 text-center border rounded-lg bg-card text-muted-foreground">
            Nenhum participante cadastrado.
          </div>
        ) : (
          participants.map((p) => (
            <div key={p.id} className="border rounded-xl p-5 bg-card relative overflow-hidden group">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="font-semibold text-lg">{p.name}</h3>
                  <p className="text-sm text-muted-foreground capitalize">
                    {p.relationship_type}
                  </p>
                </div>
                <Badge variant={p.active ? 'default' : 'secondary'}>
                  {p.active ? 'Ativo' : 'Inativo'}
                </Badge>
              </div>

              <div className="space-y-2 mt-4 text-sm">
                {settings.plr_enabled && p.relationship_type !== 'prestador_externo' && (
                  <div className="flex justify-between items-center py-1 border-b border-border/50">
                    <span className="text-muted-foreground">Participação (PLR)</span>
                    <span className="font-medium">{p.participation_percentage}%</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-1 border-b border-border/50">
                  <span className="text-muted-foreground">Pró-labore mensal</span>
                  <span className="font-medium">{p.receives_pro_labore ? 'Sim' : 'Não'}</span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-2">
                <ParticipantForm 
                  plrEnabled={settings.plr_enabled}
                  initialData={{
                    id: p.id,
                    name: p.name,
                    relationship_type: p.relationship_type as 'socio'|'prestador'|'prestador_externo',
                    participation_percentage: Number(p.participation_percentage),
                    commission_percentage: Number(p.commission_percentage || 0),
                    fixed_monthly_amount: Number(p.fixed_monthly_amount),
                    receives_pro_labore: p.receives_pro_labore,
                    active: p.active
                  }}
                  trigger={
                    <Button variant="outline" className="w-full gap-2">
                      <UserCog className="w-4 h-4" /> Editar
                    </Button>
                  }
                />
                <DeleteParticipantButton id={p.id} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
