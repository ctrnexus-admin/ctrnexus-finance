# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
# CTR Nexus Finance — Contexto do Sistema

**Objetivo:**
MVP do "CTR Nexus Finance", um sistema web financeiro single-user construído sob o princípio de YAGNI (You Aren't Gonna Need It).

**Stack Tecnológica & Ferramentas:**
* Frontend: Next.js 16 (App Router), React, TypeScript, Tailwind CSS, Shadcn/UI, Lucide React, Recharts, React Hook Form, Zod, TanStack Table.
* Backend/DB: Next.js Server Actions, Supabase Auth (Apenas Email/Senha), Supabase PostgreSQL.
* MCP Server: O servidor MCP do Supabase já está conectado. Utilize-o ativamente para inspecionar o banco, executar migrations, criar tabelas ou aplicar políticas de RLS diretamente.

**Autenticação e Permissões:**
* Sistema de usuário único responsável pelo financeiro.
* Sem multiusuários, perfis, RBAC ou magic links. Sessão segura com cookies httpOnly.

**Regras de Negócio Fundamentais:**
* **Despesas Centralizadas:** Imposto NF, INSS, infraestrutura e custos operacionais saem exclusivamente do caixa da empresa. Nunca descontar diretamente dos participantes.
* **Imposto NF:** 6% retido sobre receitas tributáveis.
* **Pró-labore:** Fixo em R$ 1.700,00 para participantes com a flag `receives_pro_labore` ativa.
* **INSS:** 11% sobre o pró-labore, obrigação da empresa.
* **Caixa Operacional:** `Receitas - Imposto NF - INSS - Pró-labore - Despesas`.
* **Regra de Déficit:** O caixa nunca fica negativo. Se Déficit < 0, o valor absoluto é dividido em partes iguais como "aporte obrigatório" entre os participantes ativos elegíveis, gerando passivo (dívida) para a empresa.
* **Prioridade de Distribuição:** A empresa deve devolver aportes pendentes aos participantes antes de distribuir qualquer lucro. A distribuição só ocorre com Caixa Operacional positivo e 0 aportes pendentes.

**Estrutura de Banco de Dados (Abordagem YAGNI - Ledger Unificado):**
1. `participants`: id, name, relationship_type, participation_percentage, receives_pro_labore, active.
2. `transactions`: Tabela central única (receitas, despesas, impostos, pró-labore, aportes e devoluções). Campos: id, date, type, amount, description, participant_id (nullable).
3. `monthly_closings`: id, month, year, snapshot_data (JSONB com totais consolidados do mês).
4. `distributions`: id, closing_id, participant_id, pro_labore_amount, distribution_amount, return_amount.

**Diretrizes de UX/UI e Segurança:**
* O usuário lança apenas: Receitas, Despesas e Aportes. O resto é calculado automaticamente.
* O botão "Fechar Competência" exige Modal de confirmação -> Server Action Atômica -> Toast de sucesso -> Atualização otimista.
* Design premium e limpo (estilo Stripe/Linear) usando Shadcn.
* RLS (Row Level Security) ativado no Supabase, validação com Zod no servidor.
* Exportação suportada estritamente em CSV.