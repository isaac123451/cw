# Regras prontas (vindas do CW Reputação)

Copiar esta pasta inteira para `src/lib/regras/` no projeto do Lovable.
Sem dependência nenhuma de servidor, banco ou framework — compilam sozinhas (TypeScript strict).

| Arquivo | O que faz |
|---|---|
| `adaptadores.ts` | Converte as linhas do Supabase novo para o formato das regras (`paraCaso`, `paraNps`, `SELECT_CASO_RA`, `SELECT_CASO_NPS`) |
| `reputation.service.ts` | Nota do Reclame Aqui (fórmula do portal), janelas 6/12 meses, evolução, ranking por categoria, fuso de Brasília |
| `indiceRA.ts` | Como a nota estava num dia passado, nota detalhada (4 casas), evolução |
| `horasUteis.ts` | Minutos úteis entre duas datas, próximo dia útil, expediente e feriados |
| `nps.ts` / `nps.service.ts` / `tratativa.ts` | Segmentos, tipos de tratativa, quem respondeu, SLA do 1º contato, 2 h para "sem retorno", o que falta para encerrar, indicadores do guia, evolução |
| `okr.ts` | Confiança recuperada (respondentes x "sim"), leitura da pesquisa de confiança na conversa |
| `conversa.ts` | Robô do restaurante x fala de gente, avisos do WhatsApp |
| `previsaoDeReclamacoes.ts` | Previsão de reclamações do mês, com o método que menos errou |
| `sla.ts`, `periodo.ts`, `ciclo.ts`, `establishment.ts`, `taxonomia.ts`, `case.ts`, `plural.ts` | Prazos, períodos, ciclos, documento (CNPJ/CPF), categorias, o tipo Caso, plural em português |

Não editar à mão no Lovable. Se uma regra precisar mudar, muda aqui (pelo GitHub) e vale para todas as telas.
