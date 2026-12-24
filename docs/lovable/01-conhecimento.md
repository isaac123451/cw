# Conhecimento do projeto (colar no Lovable)

> Colar este texto inteiro em **Project settings → Knowledge** (conhecimento do
> projeto) ANTES do primeiro prompt. O Lovable lê isto em toda mensagem — é o
> que evita repetir regra em cada prompt e gastar crédito explicando de novo.

---

## O que é

Um CRM de reputação para a operação de Customer Success da Cardápio Web
(sistema de cardápio digital e pedidos para restaurantes). Quem usa é a equipe
que trata reclamações do Reclame Aqui, respostas do NPS, comentários nas redes e
avaliações do Google. O cliente é o **restaurante (conta)**; uma pessoa do
restaurante é um **contato**.

## Stack (não trocar)

- React + TypeScript + Tailwind + shadcn/ui, na estrutura com que o projeto nasceu.
- Lovable Cloud (o banco embutido, base Supabase): dados, login (e-mail e senha), Edge Functions, secrets.
- **O banco já existe.** As tabelas foram criadas no SQL editor (não há migration delas no código). NÃO crie,
  renomeie ou apague tabelas, colunas ou tipos. Se precisar de algo novo no
  banco, pare e me diga o SQL — eu rodo.
- Use os tipos gerados do Supabase (`src/integrations/supabase/types.ts`).

## O modelo (as tabelas)

- `contas` — o restaurante. Vínculo por `documento` (CNPJ/CPF, só dígitos), NUNCA por nome.
- `contatos` — pessoas de uma conta (telefone só dígitos, com 55 e DDD).
- `casos` — qualquer atendimento de qualquer `canal` (reclame_aqui, nps, redes, google, whatsapp).
  `aberto_em` é a data do canal (da reclamação, da resposta da pesquisa) — é por ela que tudo se conta.
- `casos_ra` (1:1) — o que é só do Reclame Aqui: resposta pública, avaliação, nota, resolvido, voltaria, desconsiderada.
- `casos_nps` (1:1) — o que é só do NPS: nota 0–10, comentário, `segmento` (calculado pelo banco), confirmação, confiança.
- `etapas` — as colunas do quadro, por canal. A operação renomeia à vontade; as contas usam o **`papel`**
  (entrada, em_tratativa, aguardando_cliente, aguardando_avaliacao, resolvido, nao_resolvido, sem_retorno, sem_tratativa).
  Mover para etapa de papel final encerra o caso sozinho (gatilho no banco).
- `interacoes` — a linha do tempo de caso e conta: tentativa (com `resultado`), conversa, ligação, nota,
  mudança de etapa (gravada pelo banco), resposta pública, avaliação.
- `tarefas`, `metas`, `categorias` (subcategoria = `pai_id`), `causas_raiz`, `tags`, `paineis_ra`,
  `configuracoes` (linha única: expediente, feriados, prazos), `perfis` (papel: admin, gestor, agente, leitura), `auditoria`.
- Depois do login, chame `supabase.rpc("garantir_perfil")`: cria o perfil. O primeiro vira admin; os demais
  nascem com `ativo = false` e só veem "Aguardando liberação" até um admin ativar.
- Acesso: RLS no banco. Todo logado lê; agente+ escreve; gestor+ mexe em cadastros; só admin muda papel.

## As regras de negócio JÁ EXISTEM — não reescreva

Na pasta `src/lib/regras/` estão as regras testadas do sistema antigo
(índice do Reclame Aqui, prazos em horas úteis, NPS, SLA, previsão de reclamações).

- Nunca calcule nota, índice, porcentagem, prazo ou segmento direto na tela. Sempre:
  leia do Supabase com `SELECT_CASO_RA` / `SELECT_CASO_NPS`, converta com
  `paraCaso` / `paraNps` (`src/lib/regras/adaptadores.ts`) e chame a função da regra.
- Funções principais: `reputacaoDoPeriodo` e `getReputationTrend` (reputation.service),
  `getRange` (janelas 6m/12m oficiais), `segmentOf`, `isEncerrado`, `tentativasRespondidas`,
  `quandoRespondeu` (nps), `summarize`, `slaState`, `indicadoresDoGuia`, `podeEncerrar`,
  `motivoParaNaoEncerrar`, `trendByMonth` (nps.service), `preverReclamacoes` (previsaoDeReclamacoes),
  `minutosUteisEntre`, `proximoDiaUtil` (horasUteis), `confiancaRecuperada` (okr),
  `ehFalaDoCliente` (conversa — robô de restaurante não conta como resposta).
- Não altere esses arquivos. Se uma regra parecer errada, me avise.

## Como as telas devem ser (critério de toda tela)

- Uma coisa por vez: o próximo passo sempre no mesmo lugar. Pensado para quem tem TDAH.
- Lista compacta + edição no lugar (painel lateral). NADA de formulário comprido em modal.
- Salvar por botão, com confirmação **depois** que o banco aceitou (toast "Salvo"). Erro vira frase clara, não código.
- Visual refinado e discreto: fundo claro, acento roxo `#7B3FBF`, fonte Geist/Inter, cantos 12px,
  sem gradiente, sem emoji decorativo, sem "cara de IA". Avisos discretos, sem faixa grande.
- Números sempre com o recorte escrito ("de 01/06 a 30/11"). Nada de número solto.
- Casos do Reclame Aqui são chamados pelo ID numérico: "ID 256873207".
- Tudo em português do Brasil, datas dd/mm/aaaa, fuso America/Sao_Paulo.
- Responsivo, mas a prioridade é desktop 1440px.

## Como trabalhar comigo

- Faça só o que o prompt pede. Não invente tela, botão ou campo extra.
- Antes de mudar mais de 5 arquivos, me mostre o plano.
- Se algo exigir mudança no banco, pare e me mande o SQL.
- Ao terminar, diga em 3 linhas o que fez e como testar.
