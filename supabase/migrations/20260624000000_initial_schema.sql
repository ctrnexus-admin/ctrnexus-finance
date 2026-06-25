-- ENUM para tipos de transação
CREATE TYPE transaction_type AS ENUM (
  'receita',
  'despesa', 
  'aporte',
  'imposto_nf',
  'pro_labore',
  'inss',
  'devolucao_aporte'
);

-- ENUM para tipo de relacionamento
CREATE TYPE relationship_type AS ENUM (
  'socio',
  'prestador'
);

-- 1. Participantes
CREATE TABLE participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  name TEXT NOT NULL,
  relationship_type relationship_type NOT NULL DEFAULT 'socio',
  receives_pro_labore BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Transações (ledger unificado)
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  type transaction_type NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  description TEXT NOT NULL DEFAULT '',
  participant_id UUID REFERENCES participants(id),
  closing_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Fechamentos mensais
CREATE TABLE monthly_closings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year BETWEEN 2020 AND 2100),
  company_retained_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  snapshot_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, month, year)
);

-- 4. Distribuições
CREATE TABLE distributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  closing_id UUID NOT NULL REFERENCES monthly_closings(id),
  participant_id UUID NOT NULL REFERENCES participants(id),
  pro_labore_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  distribution_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  return_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Configurações globais (single-row)
CREATE TABLE settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) UNIQUE,
  nf_enabled BOOLEAN NOT NULL DEFAULT false,
  pro_labore_amount NUMERIC(12,2) NOT NULL DEFAULT 1700.00,
  nf_tax_rate NUMERIC(5,4) NOT NULL DEFAULT 0.0600,
  inss_rate NUMERIC(5,4) NOT NULL DEFAULT 0.1100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- FK para closing_id em transactions
ALTER TABLE transactions 
  ADD CONSTRAINT fk_transactions_closing 
  FOREIGN KEY (closing_id) REFERENCES monthly_closings(id);

-- Índices
CREATE INDEX idx_transactions_date ON transactions(date);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_user_period ON transactions(user_id, date);
CREATE INDEX idx_monthly_closings_user_period ON monthly_closings(user_id, year, month);
CREATE INDEX idx_distributions_closing ON distributions(closing_id);

-- Triggers para updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_participants
  BEFORE UPDATE ON participants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER set_updated_at_settings
  BEFORE UPDATE ON settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
