-- Criação da tabela de categorias de despesas
CREATE TABLE IF NOT EXISTS public.expense_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.expense_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own expense categories" 
    ON public.expense_categories 
    FOR ALL 
    USING (auth.uid() = user_id);

-- Adição do novo tipo de relacionamento (Prestador Externo)
ALTER TYPE relationship_type ADD VALUE IF NOT EXISTS 'prestador_externo';
