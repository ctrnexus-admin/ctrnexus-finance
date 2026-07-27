# Guia Definitivo de Migração de Repositório

Este guia documenta o passo a passo exato para clonar este projeto para uma nova conta do GitHub (`pdmoura`), reescrevendo o histórico de commits para que você receba os devidos créditos, e finalizando com a reconfiguração da Vercel.

Nesta estratégia (Clone Espelhado), **você terá temporariamente dois repositórios**. Apenas após validar que o novo está 100% funcional, você excluirá o antigo.

---

## Passo 1: Preparação da Vercel Atual (Backup)
Antes de mexer no Git, garanta que você não vai perder configurações importantes.
1. Acesse o painel da **Vercel** atual.
2. Vá em **Settings > Environment Variables** do projeto.
3. Copie todas as variáveis de ambiente (chaves do Supabase, URLs, etc) para um bloco de notas seguro.

## Passo 2: Criar o Novo Repositório no GitHub
1. Faça login no GitHub com a sua nova conta (`pdmoura`).
2. Crie um repositório **totalmente vazio** (não marque a opção de adicionar README ou .gitignore).
3. Copie a URL do novo repositório (ex: `https://github.com/pdmoura/ctrnexus-finance.git`).

## Passo 3: O Clone Espelhado (Na sua máquina)
Você não vai usar a pasta atual onde está trabalhando. Abra um terminal em uma **outra pasta** (ex: Documentos) e faça um clone especial ("bare/mirror") que baixa não só o código, mas a essência do repositório (todas as branches e histórico oculto):

```bash
git clone --mirror https://github.com/ctrnexus-admin/ctrnexus-finance.git
cd ctrnexus-finance.git
```

## Passo 4: Reescrevendo a História (Opcional, mas recomendado para o seu caso)
Se quiser garantir que **todos os commits antigos** troquem de nome e e-mail para a conta nova, rode este script no PowerShell (substitua pelo seu nome e e-mail real da conta `pdmoura`):

```powershell
git filter-branch -f --env-filter '
    OLD_EMAIL="santidevup07@gmail.com"
    CORRECT_NAME="pdmoura"
    CORRECT_EMAIL="seu_email_pdmoura@dominio.com"
    
    if [ "$GIT_COMMITTER_EMAIL" = "$OLD_EMAIL" ]
    then
        export GIT_COMMITTER_NAME="$CORRECT_NAME"
        export GIT_COMMITTER_EMAIL="$CORRECT_EMAIL"
    fi
    if [ "$GIT_AUTHOR_EMAIL" = "$OLD_EMAIL" ]
    then
        export GIT_AUTHOR_NAME="$CORRECT_NAME"
        export GIT_AUTHOR_EMAIL="$CORRECT_EMAIL"
    fi
' --tag-name-filter cat -- --branches --tags
```

## Passo 5: Enviando para a Conta Nova
Agora você vai "empurrar" todo esse histórico (reescrito ou não) para o repositório vazio que você criou no Passo 2:

```bash
# Empurra tudo (branches, tags, histórico) para a conta pdmoura
git push --mirror https://github.com/pdmoura/ctrnexus-finance.git
```

**Pronto! O GitHub da conta nova já tem todo o código.** Você já pode apagar essa pasta `.git` espelhada do seu computador, ela não serve mais.

## Passo 6: Subindo o Projeto na Nova Vercel
1. Faça login na Vercel com a conta conectada ao `pdmoura`.
2. Clique em **Add New... > Project** e selecione o novo repositório `ctrnexus-finance`.
3. Cole as Variáveis de Ambiente (que você salvou no Passo 1).
4. Clique em **Deploy**.
5. Verifique se o site abriu e está funcionando corretamente (teste o login, banco de dados, etc).

## Passo 7: Limpeza (Exclusão da Conta Antiga)
Como tudo está rodando perfeitamente na conta nova, você já pode limpar a casa:
1. Vá na **Vercel antiga**, abra o projeto, acesse **Settings > Advanced** e exclua o projeto.
2. Vá no **GitHub antigo** (`ctrnexus-admin`), acesse **Settings > Danger Zone** no repositório e exclua o repositório original.

A partir desse momento, a migração está totalmente concluída e independente!
