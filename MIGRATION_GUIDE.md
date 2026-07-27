# Guia Definitivo de Migração de Repositório

Este guia documenta o passo a passo exato para clonar este projeto para uma nova conta do GitHub (`pdmoura`), reescrevendo o histórico de commits para que você receba os devidos créditos, e finalizando com a reconfiguração da Vercel.

Nesta estratégia (Clone Espelhado), **você terá temporariamente dois repositórios**. Apenas após validar que o novo está 100% funcional, você excluirá o antigo.

---

## Passo 1: Preparação (Backup da Vercel e Arquivos Locais)
Antes de mexer no Git, garanta que você não vai perder configurações importantes.
1. **Vercel:** Acesse o painel da Vercel atual, vá em **Settings > Environment Variables** e copie todas as variáveis (chaves do Supabase, URLs) para um bloco de notas seguro.
2. **Arquivos Locais (Agentes e Contexto):** Lembre-se que o clone espelhado só copia o que está **comitado**. Se você tem arquivos de configuração de IA (como `.gemini`, pastas `.agents`, `skills/` locais ou arquivos ignorados no `.gitignore`) que nunca foram subidos pro GitHub, faça uma cópia dessas pastas agora para outro lugar do seu computador. Você precisará colar elas no novo repositório depois.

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
    CORRECT_EMAIL="sudwarriormoura@gmail.com"
    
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

**Pronto! O GitHub da conta nova já tem todo o código.** 

## Passo 5.5: Restaurando Contexto Local (Agentes)
Se você tem arquivos de agentes ou contexto que **não estavam no Git** (que você salvou no Passo 1), agora é a hora de clonar o repositório novo na sua área de trabalho normal:
```bash
git clone https://github.com/pdmoura/ctrnexus-finance.git
```
Entre na pasta nova e **cole** todas aquelas pastas de agentes, configurações e arquivos locais que você fez backup. Agora seu ambiente local está perfeito e idêntico ao antigo.

Você já pode apagar a pasta `.git` espelhada e também a pasta do projeto antigo original do seu computador, elas não servem mais.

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

---

# Estratégia Alternativa (Migração Mantendo a Mesma Pasta Local)

Se você tem um repositório (com várias branches) e **deseja continuar usando a mesmíssima pasta no seu computador** (preservando todos os seus arquivos não comitados, `.gemini`, pastas `.agents`, etc) sem precisar clonar novamente, siga este fluxo:

## 1. Reescrever o Histórico Localmente
Abra o terminal **dentro da pasta do repositório antigo** que você já tem. Rode o script de `git filter-branch` (mostrado no Passo 4 acima) com suas novas credenciais. O Git reescreverá todas as branches locais ali mesmo.

## 2. Preparar o Novo Destino
Vá no GitHub com a sua nova conta (`pdmoura`) e crie um repositório **totalmente vazio**. Copie a URL dele.

## 3. Desplugar e Plugar (Troca de Remote)
Ainda no terminal da sua pasta local, remova a conexão com o repositório antigo e aponte para o novo:
```bash
git remote set-url origin https://github.com/pdmoura/nome-do-repo.git
```

## 4. Enviar Tudo para o GitHub Novo
Como o seu repositório local tem várias branches e todas foram reescritas, você deve forçar o envio de tudo para a nova URL:
```bash
git push --force --all origin
git push --force --tags origin
```

**Pronto!** O seu GitHub novo recebeu todo o projeto, e a sua pasta local continuou intacta, sem perder nenhuma configuração de agentes. Você já pode configurar a Vercel nova e apagar o repositório do GitHub antigo.
