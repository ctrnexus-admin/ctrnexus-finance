-- Adiciona as colunas necessárias na tabela de fechamentos
ALTER TABLE monthly_closings 
ADD COLUMN IF NOT EXISTS company_retention_percent NUMERIC NOT NULL DEFAULT 25,
ADD COLUMN IF NOT EXISTS partners_covered_deficit BOOLEAN NOT NULL DEFAULT FALSE;

-- Atualiza a constraint de tipos de transação para aceitar a distribuição de lucros e pagamentos de pró-labore.
-- NOTA: O Supabase (PostgreSQL) exige recriar a constraint caso seja um CHECK.
-- Se "transaction_type" for um ENUM type, use:
-- ALTER TYPE transaction_type ADD VALUE IF NOT EXISTS 'distribuicao_lucro';
-- ALTER TYPE transaction_type ADD VALUE IF NOT EXISTS 'pagamento_pro_labore';

-- Como no MVP atual a tabela transactions foi criada com um CHECK de texto, executamos isto:
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_type_check;

ALTER TABLE transactions ADD CONSTRAINT transactions_type_check 
CHECK (type IN ('receita', 'despesa', 'aporte', 'devolucao_aporte', 'imposto_nf', 'inss', 'pro_labore', 'distribuicao_lucro', 'pagamento_pro_labore'));

-- Força o reload do cache do schema para a API (Supabase)
NOTIFY pgrst, 'reload schema';
