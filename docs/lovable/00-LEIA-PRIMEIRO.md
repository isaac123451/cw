# Do CW Reputação para o Lovable — o guia

**A ideia em uma frase:** não peça ao Lovable para "recriar o CW Reputação".
Dê a ele o banco pronto, as regras prontas e uma tela por vez. O Lovable só
desenha telas — que é o que ele faz bem e barato. O resto (banco, regras,
importação de dados, correções grandes) é feito fora dele, sem gastar crédito.

## O pacote

| Arquivo | O que é | Gasta crédito? |
|---|---|---|
| `02-banco.sql` | O banco inteiro: tabelas, acesso por papel, gatilhos, etapas de partida. Testado. | Não é prompt — você cola no SQL editor do Lovable |
| `01-conhecimento.md` | O texto para colar no Knowledge do projeto | Não |
| `regras/` | 17 arquivos com as regras que já funcionam (índice do RA, horas úteis, NPS, SLA, previsão, robô x gente, confiança) + o adaptador para o banco novo. 7,6 mil linhas, compilam sozinhas. | Não — vai pelo GitHub |
| `03-prompts.md` | Os 8 prompts, em ordem, cada um com "Pronto quando" | Sim — é aqui que o crédito vai |

## O que entra (o que o CW Reputação acertou)

- **A conta (o restaurante) no centro.** Reclamação, NPS, rede, Google e conversa penduram nela. Vínculo por CNPJ/CPF, nunca por nome.
- **Um caso para qualquer canal**, com o que é só do RA e só do NPS em tabelas à parte.
- **Etapas como cadastro, com papel fixo.** A operação renomeia colunas sem quebrar as contas.
- **Uma linha do tempo só** por caso e por conta — a troca de etapa é gravada pelo banco, ninguém esquece.
- **As contas oficiais:** nota do Reclame Aqui pela fórmula do portal, janelas de 6/12 meses, prazos em horas úteis com expediente e feriado, ciclo do NPS (2 h para "sem retorno", encerramento só com o que o guia pede), confiança sobre os respondentes, robô do restaurante não conta como resposta, previsão do mês.
- **"Meu dia"** com um próximo passo de cada vez.
- **Acesso por papel no próprio banco** (admin, gestor, agente, leitura) e **auditoria** de tudo.

## O que fica de fora (por enquanto ou de vez)

- Histórico de versões/Novidades, bancadas de teste, telas de diagnóstico, OKR, prêmio, disparos em lote: peso que não é CRM.
- **Fase 2**, depois que o núcleo estiver de pé: importação automática do Wootric, a extensão do navegador (vai falar com Edge Functions no lugar das rotas atuais), IA do dia, vigia do Reclame Aqui, conversas do WhatsApp.

## Passo a passo

1. **Projeto no Lovable, no workspace da empresa.** Primeiro prompt, só para nascer:
   "Crie uma página inicial vazia escrito CRM e ative o Lovable Cloud. Não crie tabelas."
   O Cloud é o banco embutido: **não precisa de conta nem de e-mail no Supabase**.
   Confira quem do workspace enxerga o projeto — ele vai guardar dado de cliente.
2. **O banco.** Database → Manage → SQL editor → cole `02-banco.sql` inteiro → Run.
3. **Knowledge e GitHub.** Cole `01-conhecimento.md` no Knowledge do projeto e conecte o GitHub.
   Precisa de uma conta do GitHub; se o workspace ainda não tiver conexão, um dono ou admin dele tem que criar.
   Entre você primeiro no app: o primeiro login vira admin.
4. **As regras pelo GitHub (eu faço).** Me passe o endereço do repositório. Eu copio `regras/` para `src/lib/regras/` e mando o commit — o Lovable recebe sozinho. Zero crédito.
5. **Os prompts de `03-prompts.md`, um por vez.** Teste o "Pronto quando" antes do próximo.
6. **Os dados (eu faço).** Com o núcleo de pé, gero arquivos SQL com os dados do CW Reputação (contas, contatos, casos, RA, NPS, linha do tempo), em partes, e você cola no SQL editor. O Lovable Cloud não tem importação de arquivo nem conexão direta de fora, por isso o caminho é este.

## Como gastar pouco crédito

1. **Um prompt = uma tela ou uma função.** Prompt com cinco pedidos vira cinco problemas.
2. **Knowledge bem feito economiza em toda mensagem.** Regra que vale sempre vai lá, não no prompt.
3. **Não deixe o Lovable criar o banco.** Ele gasta crédito e cria do jeito dele. O banco já está pronto.
4. **Plano antes de obra.** Para coisa grande, use o modo de conversa (Chat) e peça "me mostre o plano, não altere nada". Ajuste o plano e só depois mande executar.
5. **Ajuste visual sem prompt.** Cor, texto, espaçamento: use a edição visual (selecionar o elemento na pré-visualização) em vez de descrever em texto.
6. **Errou feio? Volte, não remende.** Use o histórico para voltar à versão anterior e mande o prompt de novo, mais claro. Três "conserta isso" seguidos costumam custar mais que refazer o passo.
7. **Erro: cole o texto exato** (modelo no fim de `03-prompts.md`). "Não funciona" faz o Lovable adivinhar.
8. **Correção grande, refatoração, script: comigo.** Pelo GitHub eu altero o código daqui e o Lovable sincroniza. Use o Lovable para o que é tela.
9. **Teste antes do próximo prompt.** Erro descoberto três telas depois custa três vezes.

## O que saber do Lovable Cloud

- O uso do banco sai dos créditos do workspace, com uma cota mensal incluída no plano. Se os créditos da empresa acabarem, o app **pausa** — combine com quem cuida do workspace.
- Dá para exportar o banco inteiro (Database → Manage → Settings → Export data) e levar para outro lugar depois. Não é um clique, mas você não fica preso.
- "Remove database" apaga tudo, inclusive os backups. Não use.
- O que roda no SQL editor não vira arquivo no código: guarde todo SQL novo junto do `02-banco.sql`.

## Dicas para ficar bem feito

- Diga **o que é pronto** ("Pronto quando…"). O Lovable para quando acha que acabou; o critério tem que ser seu.
- Diga **o que não fazer** ("não crie tabelas", "não mexa em outras telas").
- Nomeie as coisas como no banco (`casos.etapa_id`, `interacoes`) — menos chance de ele inventar campo.
- Peça **painel lateral, não modal** e **salvar por botão** — já está no Knowledge, mas repita se ele escorregar.
- Mostre uma referência: um print do CW Reputação da tela equivalente ajuda muito mais que descrição.
- Publique e use de verdade depois de cada fase. O que incomoda no uso real vira o próximo prompt.
