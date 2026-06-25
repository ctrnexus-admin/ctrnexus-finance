# CTR Nexus Finance

MVP do "CTR Nexus Finance", um sistema web financeiro single-user construído sob o princípio de YAGNI (You Aren't Gonna Need It).

## Stack Tecnológica
* Frontend: Next.js 16 (App Router), React, TypeScript, Tailwind CSS, Shadcn/UI
* Backend/DB: Next.js Server Actions, Supabase Auth (Apenas Email/Senha), Supabase PostgreSQL

## Funcionalidades
* Dashboard de visualização financeira
* Lançamentos: Receitas, Despesas, Impostos e Pró-labore
* Fechamento Mensal automatizado com snapshot de competência
* Gestão de Participantes (Sócios e Prestadores)

## Executando o Projeto

Crie um arquivo `.env.local` na raiz do projeto com suas credenciais do Supabase:
```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
```

Instale as dependências e inicie o servidor:

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no seu navegador para ver o sistema.
