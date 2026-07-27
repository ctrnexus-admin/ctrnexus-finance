# CTR Nexus Finance - Project Handover & Analysis

Este documento foi gerado automaticamente ao final do ciclo de desenvolvimento do MVP para servir como **contexto principal para futuros agentes de IA (Handover)**.

## 1. Contexto do Projeto (O que é)
O **CTR Nexus Finance** é um sistema financeiro web *single-user* projetado com a filosofia YAGNI (You Aren't Gonna Need It). 
Ele automatiza e centraliza as regras de negócio de um estúdio/agência, onde:
- A empresa arca com custos fixos e operacionais (Impostos, INSS, Infra).
- O caixa da empresa nunca fica negativo (regras estritas de déficit e aportes obrigatórios).
- A prioridade de lucro exige primeiro o pagamento de dívidas (devolução de aportes).

**Stack Tecnológica:**
- Frontend: Next.js 16 (App Router), React, TypeScript, Tailwind CSS, Shadcn/UI (Modo Claro/Escuro implementados).
- Backend: Next.js Server Actions e Supabase Auth (Apenas Email/Senha).
- Database: Supabase PostgreSQL com Row Level Security (RLS) habilitado.

## 2. Status Atual: MVP 100% Concluído
O escopo principal do MVP foi validado e está **completamente entregue**, com as seguintes implementações:

1. **Motor de Cálculo (`lib/utils/calculations.ts`):** 
   - Retenção de 6% de NF.
   - Retenção e distribuição de Pró-labore e INSS (11%).
   - Cálculo automático da fatia da empresa vs fatia de sócios.
   - Regra do Déficit e geração de "Aportes Obrigatórios".
   - Prioridade na Devolução de Aportes antes da distribuição de lucros (PLR).

2. **Interface YAGNI e Premium (`/ui-ux-pro-max`):** 
   - Usuário cadastra estritamente **Receitas, Despesas e Aportes**. Tudo o que é dedução ou divisão (Impostos, INSS, PLR) é gerado como **Lançamento Automático** pelo backend no momento de fechar a competência.
   - Design polido estilo Stripe/Linear, com uso de Skeletons (Suspense) e paleta neutra (Zinc no Light Mode).
   
3. **Banco de Dados (Ledger Central):**
   - Tudo gira em torno de 4 tabelas: `participants`, `transactions` (Livro-caixa unificado), `monthly_closings` (Snapshot em JSONB), e `distributions`.

4. **Features Chave Prontas:**
   - Fechamento e Reabertura de Mês (Atômico, com Rollback de proteção).
   - Histórico e simulador de fechamento.
   - Exportação para CSV (`lib/utils/csv.ts`).
   - Gerenciamento de Participantes (Sócios, Prestadores, Prestadores Externos).

## 3. Diretrizes para o Próximo Agente de IA

Se você é um agente de IA assumindo este projeto, **leia atentamente o arquivo `AGENTS.md`** na raiz do projeto. Além disso, siga estas regras:

- **Mantenha a Simplicidade (YAGNI):** Não invente perfis de usuários, RBAC, ou tabelas auxiliares que o usuário não solicitou. O sistema tem um único administrador.
- **Server Actions são a Fonte da Verdade:** Toda mutação (`insert/update/delete`) ocorre em `app/actions/`. Não exponha lógicas de negócios no Client Components.
- **Design:** Siga as regras do design system configurado em `globals.css`. A interface usa Tailwind e os componentes Radix/Shadcn estão em `components/ui`. Ao adicionar novas features, mantenha o espaçamento, contraste acessível e as micro-interações já presentes.
- **Cuidado com o Motor de Cálculo:** Alterações em `calculations.ts` devem ser rigorosamente validadas, pois impactam o fechamento de meses, geração de transações automáticas e histórico da empresa.

---
*Gerado por Antigravity (Google DeepMind) - MVP Cycle Completed.*
