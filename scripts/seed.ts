import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error("❌ Faltam variáveis de ambiente NEXT_PUBLIC_SUPABASE_URL e/ou SUPABASE_SERVICE_ROLE_KEY.")
  console.error("Execute o script usando: npx tsx --env-file=.env.local scripts/seed.ts")
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function seed() {
  console.log('🌱 Iniciando seed...')

  // 0. Obter o usuário
  console.log('🔍 Buscando usuário do sistema...')
  const { data: { users }, error: authError } = await supabase.auth.admin.listUsers()
  if (authError || !users || users.length === 0) {
    console.error('❌ Não foi possível encontrar nenhum usuário cadastrado no Supabase Auth.')
    console.error('Crie uma conta na tela de login primeiro!')
    process.exit(1)
  }
  const userId = users[0].id
  console.log(`✅ Usuário encontrado: ${users[0].email} (${userId})`)

  // Limpa as tabelas (Cuidado: limpa tudo!)
  console.log('🧹 Limpando dados antigos...')
  await supabase.from('transactions').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('participants').delete().neq('id', '00000000-0000-0000-0000-000000000000')

  // 1. Participantes
  console.log('👥 Inserindo participantes (mock)...')
  const { data: participants, error: pError } = await supabase.from('participants').insert([
    { user_id: userId, name: 'Matheus Araujo', relationship_type: 'socio', participation_percentage: 50, receives_pro_labore: true, active: true },
    { user_id: userId, name: 'Matheus Tavares', relationship_type: 'socio', participation_percentage: 50, receives_pro_labore: true, active: true },
    { user_id: userId, name: 'Pedro', relationship_type: 'prestador', participation_percentage: 0, receives_pro_labore: true, active: true } // Prestador-sócio
  ]).select()

  if (pError) throw pError
  console.log(`✅ ${participants.length} participantes inseridos.`)

  // 2. Transações do mês atual
  console.log('💸 Inserindo lançamentos...')
  const today = new Date()
  const year = today.getFullYear()
  const month = (today.getMonth() + 1).toString().padStart(2, '0')

  const { error: tError } = await supabase.from('transactions').insert([
    { user_id: userId, date: `${year}-${month}-05`, type: 'receita', amount: 20000, description: 'Faturamento Mensal (Cliente X)' },
    { user_id: userId, date: `${year}-${month}-12`, type: 'receita', amount: 5000, description: 'Desenvolvimento de Módulo (Cliente Y)' },
    { user_id: userId, date: `${year}-${month}-15`, type: 'despesa', amount: 350, description: 'Infraestrutura e Servidores AWS' },
    { user_id: userId, date: `${year}-${month}-20`, type: 'despesa', amount: 250, description: 'Contabilidade e Assessoria' },
    { user_id: userId, date: `${year}-${month}-28`, type: 'aporte', amount: 1500, description: 'Aporte de Fluxo de Caixa', participant_id: participants[0].id }
  ])

  if (tError) throw tError
  console.log('✅ Lançamentos inseridos com sucesso.')

  console.log('🎉 Seed concluído!')
}

seed().catch(console.error)
