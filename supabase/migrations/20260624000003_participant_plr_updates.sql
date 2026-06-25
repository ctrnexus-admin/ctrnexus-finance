-- 1. Alterar o ENUM (Apenas se já não existir 'prestador_externo')
-- O Supabase (Postgres) exige o COMMIT ao alterar tipos ENUM fora de blocos de transação explícitos em versões antigas, 
-- mas no script de migration do db push ele lidará com isso se formos cuidadosos.
ALTER TYPE relationship_type ADD VALUE IF NOT EXISTS 'prestador_externo';

-- 2. Adicionar novas colunas em participants
ALTER TABLE participants ADD COLUMN IF NOT EXISTS participation_percentage NUMERIC(5,2) NOT NULL DEFAULT 0;
ALTER TABLE participants ADD COLUMN IF NOT EXISTS fixed_monthly_amount NUMERIC(12,2) NOT NULL DEFAULT 0;

-- 3. Adicionar coluna em settings
ALTER TABLE settings ADD COLUMN IF NOT EXISTS plr_enabled BOOLEAN NOT NULL DEFAULT false;
