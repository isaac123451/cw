# Os prompts, em ordem

Um prompt por vez. Só mande o próximo quando o anterior estiver **funcionando
e testado** (o "Pronto quando" de cada um). Cada prompt é pequeno de propósito:
prompt grande é onde o Lovable inventa, quebra o que já funcionava e você gasta
crédito consertando.

Antes do prompt 1: o banco já rodou (`02-banco.sql`), o Knowledge já foi colado
(`01-conhecimento.md`) e a pasta `src/lib/regras/` já está no repositório
(ver o guia, passo 4).

---

## Prompt 1 — Base: login, menu, layout

```
Crie a base do app usando o Lovable Cloud deste projeto. NÃO crie tabelas nem migrations: o banco já existe (ver Knowledge). Primeiro atualize os tipos do banco e me liste as tabelas que encontrou.

1. Login com e-mail e senha (Supabase Auth) e cadastro com nome (vai em user_metadata.nome). Depois de entrar, chame `supabase.rpc("garantir_perfil")`. Se o perfil vier com ativo = false, mostre só a tela "Aguardando liberação de um administrador" e o botão Sair. Recuperar senha por e-mail.
2. Rotas protegidas: quem não está logado vai para /entrar. Leia o perfil em `perfis` (nome, papel) e guarde num contexto `useSessao()`.
3. Layout: barra lateral fixa à esquerda com: Meu dia, Contas, Reclame Aqui, NPS, Redes, Google, Tarefas, Análise, Cadastros (só gestor/admin). Topo com busca global (placeholder por enquanto) e o nome da pessoa com menu "Sair".
4. Cada item do menu abre uma página vazia com o título e o texto "Em construção" — só a navegação agora.
5. Componente padrão de feedback: toast de sucesso ("Salvo") só depois que o Supabase confirmar, e toast de erro com frase clara.

Visual conforme o Knowledge. Não faça nada além disso.
```

**Pronto quando:** você cria a conta, entra, vê o menu, navega por todas as páginas e sai. O primeiro usuário é admin; um segundo cadastro de teste cai em "Aguardando liberação" e não vê nada.

---

## Prompt 2 — Contas e contatos

```
Página Contas (/contas), usando as tabelas `contas` e `contatos`.

1. Lista compacta (tabela densa): nome, documento formatado (CNPJ/CPF), cidade/UF, plano, situação, responsável, nº de casos abertos. Busca por nome, documento (só dígitos), telefone ou e-mail. Filtro por situação e responsável. Paginação de 50.
2. Botão "Nova conta": painel lateral (Sheet do shadcn, à direita), não modal. Campos: nome*, documento (guarda só dígitos; valida CNPJ/CPF com `digitosDoDocumento`/validação de src/lib/regras/establishment.ts), plano, cidade, UF, telefone, e-mail, situação, responsável.
3. Clicar numa conta abre /contas/:id — a ficha:
   - cabeçalho com nome, documento, situação (editar no lugar, salvar por botão);
   - abas: "Linha do tempo" (interacoes da conta e dos casos dela, mais recente em cima), "Casos" (todos os canais, com canal, título, etapa, aberto em), "Contatos" (lista + adicionar/editar no lugar), "Tarefas".
4. Documento repetido: mostre "Já existe a conta X com este documento" com link, em vez de erro do banco.
```

**Pronto quando:** cria, edita e acha uma conta pelo CNPJ com ou sem pontuação; contato aparece na ficha; documento duplicado mostra a conta existente.

---

## Prompt 3 — Casos: quadro, lista e ficha (genérico, todos os canais)

```
Componentes de casos reaproveitáveis por canal. Use em /reclame-aqui, /nps, /redes e /google, cada página filtrando `casos.canal`.

1. Quadro (kanban): uma coluna por `etapas` do canal (ordem, cor). Cartão: título, conta, ID externo ("ID 256873207" no RA), responsável, tempo desde `aberto_em`, prazo (verde/âmbar/vermelho). Arrastar muda `etapa_id` (o banco grava a linha do tempo e encerra se a etapa é final — não faça isso no front).
2. Alternar quadro/lista. Lista densa com as mesmas colunas, ordenável. Filtros: etapa, responsável, categoria, período (`aberto_em`), "só meus", "só abertos".
3. Ficha do caso em painel lateral largo (não modal), abrindo por URL (?caso=id) para dar para mandar o link:
   - topo: título, conta (link para a ficha da conta), etapa (select), responsável (select), prioridade;
   - descrição;
   - "Registrar contato": meio (WhatsApp, telefone, e-mail), texto, resultado (aguardando / sem resposta / respondeu) → grava em `interacoes` tipo 'tentativa'. Se for o primeiro, grava `casos.primeiro_contato_em`;
   - "Anotar": interação tipo 'nota';
   - linha do tempo do caso;
   - vincular a uma conta existente (busca por nome/documento) ou criar conta nova a partir do caso.
4. Botão "Novo caso" (painel lateral): canal já definido pela página, título*, descrição, conta, contato, categoria, aberto em*.
```

**Pronto quando:** cria um caso, arrasta até uma etapa final e ele some dos "abertos" com `encerrado_em` preenchido e a mudança na linha do tempo; o link ?caso= abre a ficha direto.

---

## Prompt 4 — Reclame Aqui: o que é só dele + indicadores

```
Na página /reclame-aqui e na ficha do caso quando `canal = reclame_aqui`, use `casos_ra`.

1. Na ficha: bloco "Reclame Aqui" com link do RA, consumidor, resposta pública (textarea, salvar por botão; ao salvar grava `respondida_em` se estava vazia e uma interação 'resposta_publica'), e avaliação: avaliada, nota 0–10, resolvido, voltaria, consideração final, desconsiderada.
2. Prazo de resposta: `configuracoes.prazo_resposta_ra_dias` contados com `proximoDiaUtil`/expediente de src/lib/regras/horasUteis.ts — mostre "responder até dd/mm".
3. No topo da página, 4 indicadores da janela oficial de 6 meses (use `getRange("6m", "vigente", ...)` e `reputacaoDoPeriodo` de src/lib/regras/reputation.service.ts, lendo com SELECT_CASO_RA + paraCaso): Nota RA (com a faixa: Ótimo/Bom/Regular/Ruim/Não recomendada), Respondidas %, Resolvidas %, Voltaria %. Embaixo de cada um, a base ("de 76 avaliadas") e o período escrito.
4. NÃO calcule nada fora dessas funções.
```

**Pronto quando:** os 4 números batem com o painel do Reclame Aqui do mesmo período (ou com o CW Reputação, com os mesmos dados).

---

## Prompt 5 — NPS: o ciclo

```
Na página /nps e na ficha do caso quando `canal = nps`, use `casos_nps` e as regras de src/lib/regras/nps.ts e nps.service.ts (lendo com SELECT_CASO_NPS + paraNps).

1. Fila: detratores primeiro, depois neutros, depois promotores; dentro de cada um, o prazo mais perto de vencer primeiro (`slaState`). Selo do segmento com a nota.
2. Na ficha: nota, comentário, segmento, tipo da tratativa, humor depois (1–5), "O cliente confirmou que resolveu" (grava confirmado_em), pesquisa de confiança (sim / parcialmente / não, grava confianca e confianca_em).
3. Tentativa "aguardando" só pode virar "sem resposta" depois de 2 horas (`podeMarcarSemRetorno` de src/lib/regras/tratativa.ts); antes disso mostre "sem retorno a partir das HH:MM". Tentativa respondida pode voltar a "sem resposta" (botão "Não respondeu"), com nota na linha do tempo.
4. Encerrar: só pelas etapas finais; antes de mover, valide com `motivoParaNaoEncerrar` e mostre o motivo se não puder.
5. Indicadores no topo (período escolhido: Este mês, 3, 6, 12 meses): NPS, detratores contatados, detratores que responderam, confiança recuperada (respondentes x "sim", `confiancaRecuperada`).
```

**Pronto quando:** não deixa marcar "sem resposta" antes de 2 h, não deixa encerrar sem o que a regra pede, e os indicadores mudam com o período.

---

## Prompt 6 — Meu dia

```
Página /meu-dia, a primeira depois do login. Uma coisa por vez.

1. No topo, o PRÓXIMO PASSO, grande, com um botão de ação: o item mais urgente de quem está logado, nesta ordem: prazo do RA vencendo hoje → detrator sem primeiro contato → tentativa aguardando há mais de 2 h → tarefa de hoje → resto.
2. Embaixo, a fila do dia em lista curta (máximo 10 visíveis, "ver mais"), cada item com o motivo ("vence hoje 17:00", "sem contato há 6 h úteis").
3. Concluir um item: ação no lugar (registrar contato, marcar tarefa feita) e o próximo sobe sozinho. Ao zerar, uma mensagem curta de dia concluído.
4. Tarefas de hoje e atrasadas, com criar tarefa rápida (título + data + hora opcional).
```

**Pronto quando:** abrindo de manhã, o primeiro item é mesmo o mais urgente; concluir puxa o próximo sem recarregar.

---

## Prompt 7 — Cadastros (gestor/admin)

```
Página /cadastros com abas, tudo em lista compacta + edição no lugar:
1. Etapas por canal: nome, papel (select com os 8 papéis), cor, ordem (arrastar), ativa.
2. Categorias e subcategorias por canal.
3. Causas raiz: nome, área, prazo em horas úteis, palavras.
4. Tags.
5. Pessoas: lista de `perfis`, mudar papel e ativar/desativar (só admin).
6. Configurações: expediente (início, fim, dias), feriados, prazo de resposta do RA, prazo de 1º contato do NPS.
Agente e leitura não veem esta página.
```

**Pronto quando:** renomear uma etapa muda o quadro na hora e não quebra nenhuma conta (as contas usam o papel).

---

## Prompt 8 — Análise

```
Página /analise com seletor de período e canal.
1. Reclame Aqui: evolução mês a mês (getReputationTrend), reclamações por categoria e subcategoria com variação contra o período anterior, e a previsão do mês (preverReclamacoes) com a faixa.
2. NPS: evolução (trendByMonth), por segmento, por causa raiz.
3. Clicar num número abre a lista dos casos que formam ele.
Gráficos com recharts, cores discretas, sempre com o período escrito.
```

---

## Depois (fase 2, cada um num prompt)

- **Importar do Wootric** (Edge Function + cron diário): busca as respostas novas e cria `casos` + `casos_nps`, ligando à conta pelo `id_no_portal`.
- **API para a extensão do navegador** (Edge Functions): o mesmo papel das rotas `/api/extensao/*` do CW Reputação — contexto do contato no WhatsApp, guardar conversa, captura do Reclame Aqui.
- **IA** (Edge Function com a chave do Gemini em secret): resumo da conversa, rascunho de resposta.

---

## Quando algo der errado

```
O erro é este: <cole o texto exato do erro ou da tela>.
Aconteceu quando eu <o que fiz>. Esperava <o que devia acontecer>.
Corrija só isso, sem mexer em outras telas.
```
