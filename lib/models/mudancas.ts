import type { FrenteDaNovidade } from "@/lib/models/novidades";

/**
 * A revisão geral rumo ao 1.0, item por item.
 *
 * **O pedido (05/10/2026).** "Não quero versões, tudo vai voltar para 1.0"
 * e "cada coisinha vou querer saber na parte de novidades da ferramenta".
 * Até aqui a tela de Novidades contava uma entrada por versão; agora a
 * aplicação fica em 1.0.0 e cada mudança — por menor que seja — é um item
 * próprio, com o que era, o que ficou e onde está.
 *
 * Três tipos, porque a pergunta de quem lê é diferente em cada um:
 * **novo** (o que dá para fazer agora e antes não dava), **melhoria** (o
 * que já existia e ficou mais rápido, mais claro ou mais fácil) e
 * **correção** (o que estava errado — conta, texto, tela — e deixou de
 * estar). A frente "Por dentro" guarda o que não aparece na tela mas muda
 * a confiança nela: conferências, segurança, tempo de build.
 *
 * A mais nova primeiro, e dentro do dia na ordem em que faz sentido ler.
 */

export type TipoDeMudanca = "novo" | "melhoria" | "correcao";

export const TIPOS_DE_MUDANCA: { id: TipoDeMudanca; nome: string; plural: string }[] = [
  { id: "novo", nome: "Novo", plural: "Novidades" },
  { id: "melhoria", nome: "Melhorou", plural: "Melhorias" },
  { id: "correcao", nome: "Corrigido", plural: "Correções" },
];

export interface Mudanca {
  /** Estável: é a chave do "novo" e do link direto (#id). */
  id: string;
  /** AAAA-MM-DD. */
  dia: string;
  tipo: TipoDeMudanca;
  frente: FrenteDaNovidade;
  titulo: string;
  /** O que era e o que ficou, em linguagem de quem usa. */
  texto: string;
  /** Onde a coisa está, quando é uma tela da plataforma. */
  href?: string;
  /** Onde está, quando não é link: "Extensão → caso aberto". */
  onde?: string;
}

export const MUDANCAS: Mudanca[] = [
  /* ---------------- a mensagem sem lacuna (30/12, 1.2.1) ---------------- */
  {
    id: "mensagem-sem-lacuna",
    dia: "2026-12-30",
    tipo: "novo",
    frente: "extensao",
    titulo: "Nenhuma mensagem sai com “[nome]” em branco",
    texto:
      "Se sobrar um espaço do modelo sem preencher, o primeiro Enter do WhatsApp não manda, e a extensão diz o que falta. O segundo Enter manda assim mesmo.",
    onde: "WhatsApp Web, em cima da caixa de escrever",
  },
  /* ---------------- o Google pela extensão (30/12, 1.2.0) ---------------- */
  {
    id: "google-entra-sozinho",
    dia: "2026-12-30",
    tipo: "novo",
    frente: "extensao",
    titulo: "Perfil do Google aberto, avaliação guardada",
    texto:
      "Com o CW Reputação novo, o perfil da Cardápio Web aberto no Google Maps já manda as avaliações que aparecem na tela. Lá, o botão Trazer do Google abre o perfil, lê todas e volta sozinho.",
    href: "/extensao",
  },
  /* ---------------- contas conferidas (30/12, 1.1.99) ---------------- */
  {
    id: "tempo-de-resposta-real",
    dia: "2026-12-30",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "O tempo de resposta está certo",
    texto:
      "Reclamação sem o tempo gravado ficava de fora, e a média mostrava 6 dias. Agora vale a diferença entre as datas, como no portal: 16,7 dias.",
    href: "/reclame-aqui/graficos",
  },
  {
    id: "retencao-sem-consumidor",
    dia: "2026-12-30",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "A Retenção não conta mais quem comprou no restaurante",
    texto:
      "Quem pedia o cancelamento de uma pizza que não chegou contava como cliente nosso, e um \"já migrei seu contato\" escrito por nós contava como cancelamento. Os dois saíram da taxa.",
    href: "/retencao",
  },
  /* ---------------- a extensão nova (30/12, 1.1.98) ---------------- */
  {
    id: "extensao-no-lovable",
    dia: "2026-12-30",
    tipo: "novo",
    frente: "extensao",
    titulo: "A extensão fala com o CW Reputação novo",
    texto:
      "O CW Reputação novo está no Lovable da empresa. O popup da extensão oferece a mudança, e nas Opções um clique escolhe qual usar. Quem não mudar continua neste, do jeito que estava.",
    href: "/extensao",
  },
  {
    id: "extensao-faca-agora",
    dia: "2026-12-30",
    tipo: "novo",
    frente: "extensao",
    titulo: "Faça agora, dentro da conversa",
    texto:
      "Com o CW Reputação novo, um cartão no WhatsApp diz o próximo passo e traz a mensagem pronta. Um botão põe na caixa da conversa, outro registra na ficha. Quem envia é sempre você.",
    href: "/extensao",
  },
  {
    id: "extensao-desenho-novo",
    dia: "2026-12-30",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "A extensão com o desenho novo",
    texto:
      "O painel, o botão, as Opções e o caso rápido ficaram claros e leves, com as cores da Cardápio Web. O tema escuro continua lá, para quem escolheu.",
    href: "/extensao",
  },
  {
    id: "extensao-painel-enxuto",
    dia: "2026-12-30",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "O Painel da extensão em três partes",
    texto:
      "O que fazer, como estão as notas e o que ver agora. A agenda e os números repetidos saíram: eles já têm lugar.",
    href: "/extensao",
  },
  {
    id: "extensao-ponte-duplicada",
    dia: "2026-12-30",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Fim do erro repetido da extensão",
    texto:
      "O registro da extensão com a plataforma falhava quando duas coisas pediam ao mesmo tempo. Agora é um por vez.",
    href: "/extensao",
  },
  /* ---------------- revisão de novembro (03/11) ---------------- */
  {
    id: "desfazer-respondeu-do-nps",
    dia: "2026-12-21",
    tipo: "melhoria",
    frente: "nps",
    titulo: "Dá para alterar o \"respondeu\" do NPS",
    texto: "Na ficha do NPS, a tentativa marcada \"o cliente respondeu\" ganhou o botão \"Não respondeu\": ela volta a sem retorno e fica uma nota com quem alterou. A IA do dia respeita a correção e não marca \"respondeu\" de novo naquele ciclo. Marcar e desfazer valem também com o ciclo encerrado, que entra em \"Detratores que responderam\".",
    href: "/nps",
  },
  {
    id: "analise-do-nps-este-mes",
    dia: "2026-12-17",
    tipo: "melhoria",
    frente: "nps",
    titulo: "Filtro \"Este mês\" na Análise do NPS",
    texto: "Ao lado de 3, 6 e 12 meses, o botão \"Este mês\" mostra do dia 1º até hoje. Vale para tudo na tela: a nota, os indicadores do guia e a confiança recuperada.",
    href: "/nps/analise",
  },
  {
    id: "confianca-sobre-respondentes",
    dia: "2026-12-17",
    tipo: "correcao",
    frente: "nps",
    titulo: "Confiança recuperada: respondentes x recuperação, sem o robô do restaurante",
    texto:
      "Na Análise do NPS, \"Confiança recuperada\" agora é a porcentagem dos detratores que responderam ao nosso contato e disseram que confiam na Cardápio Web — antes era sobre todos os detratores. A resposta automática do WhatsApp do restaurante (horário, link para pedir, \"agradecemos sua mensagem\") não conta mais como \"respondeu\": a IA marcava 9 ciclos assim, como Caramelitto, Pizzaria California e Mr.Tchê. E a pergunta \"hoje você diria que confia na Cardápio Web?\" passou a ser reconhecida na conversa, com a resposta gravada na pesquisa de confiança (a da Bublitz, \"Sim\", não tinha sido registrada).",
    href: "/nps/analise",
  },
  {
    id: "extensao-desatualizada-sem-motivo",
    dia: "2026-12-17",
    tipo: "correcao",
    frente: "extensao",
    titulo: "A extensão volta a subir junto com a plataforma",
    texto:
      "Nas versões 1.1.87 a 1.1.89 a plataforma subiu e a extensão ficou na 1.1.86, então o sino e a página da extensão diziam \"extensão desatualizada\" sem haver nada novo para pegar. A extensão voltou a ter o mesmo número da plataforma; quem carrega a extensão da pasta do projeto ou pela instalação automática recebe a 1.1.89 sozinho, em até 10 minutos.",
    href: "/extensao",
  },
  {
    id: "aviso-telefones-do-nps-parados",
    dia: "2026-12-16",
    tipo: "novo",
    frente: "nps",
    titulo: "Aviso no sino quando os telefones do NPS param de chegar",
    texto:
      "O telefone, o nome e a loja de cada resposta do NPS vêm do portal da Cardápio Web, pela extensão, enquanto a aba do portal está aberta. Em 15/12 a busca parou às 15:26 e só se percebeu no dia seguinte, com 20 respostas sem telefone. Agora o sino avisa \"Os telefones do NPS pararam de chegar\" quando a última busca passou de 2 horas úteis e há resposta esperando há mais de 1 hora útil, com o horário da última busca e o que fazer: recarregar a extensão em chrome://extensions e dar F5 na aba do portal.",
    href: "/nps",
  },
  {
    id: "previsao-do-mes-com-situacoes",
    dia: "2026-12-15",
    tipo: "novo",
    frente: "reclame-aqui",
    titulo: "Previsão do mês na Análise do Reclame Aqui, com as situações do mês",
    texto:
      "A Análise do Reclame Aqui mostra quantas reclamações devem chegar até o fim do mês: o que já chegou, o número pelos dados e as situações do mês por cima. Uma vez por dia, a IA lê as reclamações do mês, os detratores do NPS e os avisos do Slack e separa o que ainda está acontecendo (traz mais reclamações), o que foi pontual (já passou), o que foi resolvido (tende a baixar) e o que é época do ano — cada situação com os IDs que a sustentam e o quanto mexe no número. Você confirma (\"É isso\"), corrige o efeito no + e −, descarta (\"Não é\", e ela não volta no mês) ou registra o que só a equipe sabe, como um reajuste marcado. Situação sem evidência (um caso solto) aparece para você olhar, mas não mexe no número: testado nos últimos 18 meses, o ritmo do começo do mês sozinho não prevê o resto. Cada dia fica guardado, e no mês seguinte a tela mostra se as situações acertaram mais que os números.",
    href: "/reclame-aqui/analytics",
  },
  {
    id: "confianca-recuperada-na-analise",
    dia: "2026-11-17",
    tipo: "novo",
    frente: "nps",
    titulo: "Confiança recuperada na Análise do NPS",
    texto:
      "A Análise do NPS ganhou o indicador \"Confiança recuperada\": quantos detratores (por conta) tiveram a solução confirmada e responderam \"Sim\" à pesquisa de confiança, com a mesma conta do KR1 do OKR, no período escolhido na tela. Embaixo, quantos responderam Parcialmente ou Não e quantos já têm a solução confirmada e ainda esperam a pergunta. Hoje o número é baixo porque a pesquisa quase não foi registrada: em 12 meses, uma resposta \"Sim\" e dois detratores esperando a pergunta.",
    href: "/nps/analise",
  },
  {
    id: "id-do-ra-na-extensao-inteira",
    dia: "2026-11-16",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O ID do Reclame Aqui também na extensão inteira",
    texto:
      "A lista \"quem é este contato\" ainda mostrava o protocolo (RA-yep1kcHjlWzmgyDa) no lugar do ID da página. Agora ela, o aviso de prazo estourado, o caso salvo, o vínculo do NPS, o popup e o caso rápido (Alt+Shift+K) mostram \"ID 256873207\", e o caso rápido também acha a reclamação digitando o ID.",
    href: "/extensao",
  },
  {
    id: "extensao-atualiza-pelo-windows",
    dia: "2026-11-16",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "A extensão se atualiza sozinha, sem baixar nada",
    texto:
      "O Chrome não atualiza sozinho uma extensão carregada de uma pasta, e por isso cada versão nova pedia baixar o zip e trocar a pasta. Agora a instalação é um comando só, colado no PowerShell uma vez por computador (está na página Extensão). Ele põe a extensão numa pasta fixa e deixa o Windows conferindo, escondido, a cada 10 minutos: saiu versão nova, ele troca os arquivos sozinho. A extensão percebe a pasta nova em até 5 minutos e se recarrega, voltando às abas abertas do WhatsApp e do Reclame Aqui. Sem baixar, sem recarregar, sem F5.",
    href: "/extensao",
  },
  {
    id: "qual-reclamacao-e-acesso-rapido",
    dia: "2026-11-16",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Escolher a reclamação certa da conversa, e atalhos para o CW e o Reclame Aqui",
    texto:
      "Quando o mesmo contato tem mais de uma reclamação, o painel do WhatsApp lista todas, com o ID e o título, e marca a que está em foco. Um clique em \"é esta\" liga o número à reclamação certa, e o painel passa a abrir nela. Antes, o número vinculado a uma reclamação escondia as outras: a Pamela tem quatro no mesmo telefone, e o painel mostrava uma só, a errada. Logo abaixo do nome também ficam dois atalhos para a reclamação em foco: Abrir no CW e Área da empresa, no Reclame Aqui.",
    href: "/extensao",
  },
  {
    id: "ra-reconhece-de-novo",
    dia: "2026-11-16",
    tipo: "correcao",
    frente: "extensao",
    titulo: "A extensão volta a reconhecer o cliente do Reclame Aqui",
    texto:
      "O Reclame Aqui mudou a página da reclamação: o nome do consumidor passou a vir sozinho, logo acima do CPF, sem a etiqueta \"Nome social\". O painel dizia \"a reclamação está sem o nome do consumidor\" e oferecia \"Ler reclamação e adicionar ao Kanban\" para casos que já estavam no quadro, porque procurava o número da página (o ID do RA) só no protocolo. Agora ele lê o nome no layout novo, acha o caso pelo ID e reconhece que ele já está no quadro. Nos 7 casos que o vigia trouxe como \"Não informado\", o cabeçalho mostra o nome lido da página, e ao abrir a reclamação o nome é completado no caso.",
    href: "/extensao",
  },
  {
    id: "dicas-da-resposta-pelo-assunto",
    dia: "2026-11-16",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Dicas da resposta no Reclame Aqui casam pelo assunto",
    texto:
      "O \"O que costuma funcionar aqui\", que aparece quando você escreve a resposta no Reclame Aqui, juntava aprendizados por palavra solta: numa reclamação de falta de treinamento e suporte (ID 262352671) aparecia a integração de pedidos com SAIPOS e Foody, porque as duas diziam \"plataforma\" e \"quando\". Agora a dica casa pelo assunto (estorno com estorno, impressão com impressão, suporte com suporte) e vem só do que se aprendeu com as respostas públicas avaliadas, não das conversas do WhatsApp. O analista também ficou mais justo: \"entendemos\" e \"sentimos muito\" contam como reconhecer o transtorno, e \"não foi resolvido\" deixou de ser lido como dizer que resolveu.",
    href: "/reclame-aqui",
  },
  {
    id: "humor-pela-conversa",
    dia: "2026-11-16",
    tipo: "correcao",
    frente: "nps",
    titulo: "Humor do detrator lido das conversas, e robô não conta como resposta",
    texto:
      "O \"Humor do detrator depois\", na Análise do NPS, contava só quem marcava o humor à mão: 6 dos 31 detratores que responderam. Agora a IA do dia lê, na conversa do WhatsApp ligada ao NPS, como o cliente terminou depois do nosso contato (de irritado a encantado) e grava o humor quando ninguém marcou, com uma nota na ficha e o desfazer de sempre. O marcado à mão continua valendo. E a resposta automática do WhatsApp do cliente (robô de atendimento, mensagem de fora do horário, saudação da empresa) deixou de contar como o cliente respondendo: ela marcava \"respondeu\" em 3 detratores que nunca falaram.",
    href: "/nps/analise",
  },
  {
    id: "extensao-na-plataforma-e-atualizacao",
    dia: "2026-11-13",
    tipo: "novo",
    frente: "extensao",
    titulo: "A extensão na plataforma, e se atualizando sozinha",
    texto:
      "Em Conhecimento › Extensão do Chrome dá para baixar a extensão, seguir o passo a passo de instalação e ver o estado dela neste navegador: em dia, desatualizada (com o botão Atualizar agora) ou sem resposta. A extensão confere a própria pasta a cada 5 minutos e, quando os arquivos mudam, se recarrega sozinha e volta às abas abertas do WhatsApp e do Reclame Aqui, sem F5. Quando sai uma versão nova da plataforma, ela avisa com uma notificação que leva ao zip novo: é só descompactar por cima da mesma pasta.",
    href: "/extensao",
  },
  {
    id: "casos-novos-e-dia-de-cada-um",
    dia: "2026-11-13",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Casos novos para quem recebe, e o Meu dia de cada um",
    texto:
      "Em Permissões há uma marca nova, \"Recebe os casos novos\": todo caso do Reclame Aqui e das Redes que nasce sem responsável fica com quem tem a marca (hoje, a Michele). O Meu dia passou a ser de cada pessoa: o caso que tem responsável aparece só no dia dele. Quando um caso cai para você, o sino avisa \"Caso novo para você\", com o ID e um resumo: quem, o quê, a frente, a prioridade e a categoria. E todas as 393 reclamações já estão com o ID do Reclame Aqui, que aparece nas fichas, nas janelas, nos avisos e nos formulários no lugar do código do link.",
    href: "/meu-dia",
  },
  {
    id: "id-do-reclame-aqui",
    dia: "2026-11-13",
    tipo: "novo",
    frente: "reclame-aqui",
    titulo: "O ID do Reclame Aqui em cada reclamação",
    texto:
      "A plataforma passou a guardar o número que a página da reclamação mostra (\"ID: 256873207\") e a usar ele: no cabeçalho da ficha, na lista, no cartão do quadro e no painel da extensão. A busca do topo acha a reclamação pelo número inteiro ou por um pedaço dele. O vigia guarda o número sempre que lê a página, e completa as reclamações antigas aos poucos, seis por volta, sem atrasar as novas. Enquanto uma reclamação ainda não tem o número, aparece o código do endereço, como antes.",
    href: "/reclame-aqui",
  },
  {
    id: "menos-espera-ao-abrir",
    dia: "2026-11-12",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Menos espera ao abrir as telas",
    texto:
      "O sino fazia três pedidos ao servidor em toda tela, e eles andavam em fila; agora é um só. A agenda do Google, que o Meu dia pedia ao Google a cada abertura, fica guardada por 5 minutos e é renovada quando você cria, muda ou apaga um evento pela plataforma. E a leitura do Meu dia passou a dizer quanto cada parte levou, para a próxima melhora atacar a parte certa.",
    href: "/meu-dia",
  },
  {
    id: "supabase-revisado",
    dia: "2026-11-12",
    tipo: "correcao",
    frente: "bastidores",
    titulo: "Banco revisado: menos tráfego, índices e um acesso fechado",
    texto:
      "Depois da queda de 12/11 (um incidente do Supabase em São Paulo), o painel do banco foi revisado. O tráfego de saída estava em 268 MB por dia, num plano com 5 GB por mês: a maior parte vinha das etiquetas da lista do WhatsApp, que recarregavam 4.400 respostas do NPS a cada minuto e a cada gravação. Agora o índice das etiquetas dura 10 minutos, e um número confirmado no \"É este\" aparece na hora. As 23 chaves do banco sem índice ganharam índice, e a função que liga a proteção em tabela nova deixou de poder ser chamada de fora. Os avisos de segurança e de saúde do Supabase estão zerados.",
    href: "/novidades",
  },
  {
    id: "extensao-desatualizada-no-sino",
    dia: "2026-11-12",
    tipo: "novo",
    frente: "extensao",
    titulo: "A plataforma avisa quando a sua extensão ficou para trás",
    texto:
      "A extensão passou a dizer a versão dela a cada vez que fala com a plataforma. Quando ela está atrás da versão da plataforma, o sino avisa, com as duas versões e o que fazer: recarregar a extensão em chrome://extensions, em cada perfil do Chrome em que ela estiver. Foi uma extensão sem recarregar que segurou o salvamento das conversas de 06 a 10/11. No Primeiro acesso, o passo da extensão se marca sozinho quando ela aparece.",
    href: "/primeiro-acesso?aba=onde-fica#ext-whatsapp",
  },
  {
    id: "tour-em-todas-as-telas",
    dia: "2026-11-12",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "\"Primeira vez aqui?\" em todas as telas do menu",
    texto:
      "O convite do tour, no rodapé, ia a 5 telas; agora vai a todas as 34 telas do menu, durante a primeira semana de quem está no roteiro. Nas telas que não tinham tour, dois balões: o que a tela faz, no cabeçalho, e onde ela fica no menu, com a dica de fixar no alfinete. Os tours do Meu dia, Reclame Aqui, NPS, Redes e Agenda continuam como eram. Nada abre sozinho: só depois de aceitar o convite.",
    href: "/primeiro-acesso",
  },
  {
    id: "primeiro-acesso-em-5-dias",
    dia: "2026-11-12",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Primeiro acesso em uma semana guiada",
    texto:
      "O roteiro do primeiro acesso virou uma semana em 5 dias: entrar, Reclame Aqui, NPS e WhatsApp, Redes e Google, números. A tela abre só o dia de agora, com o próximo passo em destaque; os outros dias ficam recolhidos. Os passos de fazer se marcam sozinhos pelo que a plataforma registra: a marca de Recebe atendimentos, o primeiro caso, a primeira tentativa no NPS, a primeira conversa guardada, o primeiro contato nas Redes e a primeira resposta pronta usada. O cartão do Meu dia mostra o dia (Dia 2 de 5), não a contagem de passos.",
    href: "/primeiro-acesso",
  },
  {
    id: "onde-fica",
    dia: "2026-11-12",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Onde fica? Cada função, o que faz e o caminho até ela",
    texto:
      "Primeiro acesso ganhou a aba Onde fica?: as 44 funções da plataforma e da extensão, cada uma com o que faz, o caminho no menu e o botão Ir até lá, com um filtro no topo. A busca do topo (Ctrl K) passou a achar as funções pelos nomes que a gente usa: \"áudio\" leva a Conversas do WhatsApp, \"nota\" a Nota e metas, \"recebe atendimentos\" a Permissões, e \"disparo\" ou \"sino\" abrem a explicação no Onde fica?.",
    href: "/primeiro-acesso?aba=onde-fica",
  },
  {
    id: "disparo-aparece-no-whatsapp",
    dia: "2026-11-10",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O painel do disparo aparece no WhatsApp",
    texto:
      "A lista de disparo criada na plataforma não aparecia no WhatsApp Web: a extensão só procurava a lista no momento em que o WhatsApp terminava de carregar, então quem já estava com ele aberto nunca via o painel. Agora ela procura ao abrir, a cada 15 segundos e sempre que você volta para a aba do WhatsApp. A espera pelo WhatsApp não depende mais de um pedaço da página que ele muda, e o envio de cada mensagem é percebido pela mesma leitura que guarda as conversas. A extensão continua sem enviar nada sozinha: você aperta Enter em cada uma.",
    href: "/nps",
  },
  {
    id: "conversas-em-ordem-e-mais-rapidas",
    dia: "2026-11-10",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Conversas do WhatsApp na ordem certa e guardadas mais rápido",
    texto:
      "O WhatsApp dá a hora só até o minuto, e duas em cada três mensagens guardadas dividiam o minuto com outra; dentro do minuto a ordem saía ao acaso, e a conversa aparecia de cabeça para baixo. Agora a ordem segue a da tela no momento em que a conversa foi guardada, inclusive nas conversas que já estavam guardadas, e é a mesma que a IA do dia e o assistente leem. Os avisos do WhatsApp (criptografia, mensagens temporárias, \"Aguardando mensagem\") não entram mais como fala do cliente, e o \"Aguardando mensagem\" já guardado vira a mensagem de verdade quando ela chega. Mensagem e áudio sem hora ficam junto da mensagem vizinha, não no topo. Na extensão, o texto é guardado na hora e a transcrição do áudio vem na volta seguinte, e a volta passou de 20 para 8 segundos.",
    href: "/conversas",
  },
  {
    id: "nps-respondeu-registrado",
    dia: "2026-11-10",
    tipo: "melhoria",
    frente: "nps",
    titulo: "O NPS mostra quem respondeu e registra sozinho",
    texto:
      "O cartão do quadro e a lista do NPS mostram \"Respondeu · 29/10\" em verde quando o cliente respondeu, ou as tentativas e o dia da última. Quando o cliente escreve na conversa do WhatsApp ligada ao NPS depois do nosso contato, a tentativa vira \"respondeu\" sozinha, sem precisar marcar. A rotina da noite não encerra mais como Sem Retorno quem respondeu: as tentativas e os 30 dias passam a contar da última resposta do cliente. O aviso de mensagens temporárias do WhatsApp deixou de ser guardado como fala do cliente.",
    href: "/nps",
  },
  {
    id: "dia-a-dia-do-nps-sem-contato",
    dia: "2026-11-09",
    tipo: "melhoria",
    frente: "nps",
    titulo: "Dia a dia do NPS separa os encerrados sem contato",
    texto:
      "A rotina da noite encerra como Sem Retorno o ciclo que passa 30 dias sem resposta, como pede o guia, mesmo quando ninguém chegou a contatar. Nos dias 07 a 09/11 foram 88 assim, quase todos promotores. A nova coluna Sem contato mostra quantos dos encerrados de cada dia fecharam desse jeito, para o número de encerrados não parecer trabalho feito.",
    href: "/nps",
  },
  {
    id: "dia-a-dia-do-nps",
    dia: "2026-11-09",
    tipo: "novo",
    frente: "nps",
    titulo: "Dia a dia do NPS",
    texto:
      "Acima do quadro do NPS, uma linha com o dia de hoje: pesquisas que chegaram, contatados, responderam e encerrados. Aberta, mostra os últimos 14 dias, com os detratores de cada dia. O contato e a resposta contam pelo dia em que aconteceram, não pelo dia da pesquisa.",
    href: "/nps",
  },
  {
    id: "quadro-do-nps-pela-data-do-contato",
    dia: "2026-11-09",
    tipo: "melhoria",
    frente: "nps",
    titulo: "O quadro do NPS segue a data do contato",
    texto:
      "Em Aguardando Resposta e nas outras colunas de andamento, o cartão contatado há mais tempo fica em cima e o mais recente embaixo, na ordem em que foram movidos. Os que ainda não têm contato vêm depois. O cartão mostra o dia do último contato ao lado das tentativas, por exemplo \"1 tentativa · 28/10\". A coluna Novo continua na ordem de antes.",
    href: "/nps",
  },
  {
    id: "frentes-por-telefone-e-conta",
    dia: "2026-11-09",
    tipo: "correcao",
    frente: "nps",
    titulo: "O cliente do NPS aparece com as reclamações dele em outros canais",
    texto:
      "A ficha do NPS, em \"Nas quatro frentes\", cruzava com o Reclame Aqui e as Redes só pelo e-mail, pelo estabelecimento ligado à mão e pelo nome. Quase nenhum NPS é ligado à mão, e o e-mail do NPS raramente é o mesmo da reclamação. Agora o cruzamento usa também o telefone (o NPS tem o do portal em quase todas as respostas), comparado pelos 8 últimos dígitos, e a conta do Wootric, que leva ao estabelecimento e às reclamações dele. Medido nas 5.189 respostas: as que mostram outra frente passam de 51 para 76. A ficha do cliente também passou a cruzar pelo telefone.",
    href: "/nps",
  },
  {
    id: "audio-conferido-no-whatsapp",
    dia: "2026-11-09",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Áudio do WhatsApp: a causa conferida na página de verdade",
    texto:
      "Olhando o WhatsApp Web aberto: os ícones que a extensão procurava para achar a mensagem de voz não existem mais. Numa conversa com 2 áudios, a busca antiga achava 0, e a nova (pela barra do player e pelo rótulo \"Mensagem de voz\") acha os 2. A pausa agora também é reconhecida pelo rótulo \"Pausar mensagem de voz\". Vale depois de recarregar a extensão no Chrome.",
    onde: "Extensão → WhatsApp",
  },
  {
    id: "conversas-guardam-e-audio",
    dia: "2026-11-09",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Conversas do WhatsApp: guardam mais e o áudio volta a ser transcrito",
    texto:
      "Em novembro, a extensão guardou de 22 a 44 mensagens por dia, contra 140 a 225 no fim de outubro, e nenhum áudio foi transcrito em 30 dias. Eram três motivos. A conversa só era guardada se o contato já tivesse ficha. Agora, nos dois WhatsApps de trabalho (o do Reclame Aqui e o do NPS e Redes), toda conversa individual é guardada, e o vínculo vem depois em Conversas. O áudio só era pego por um caminho que o WhatsApp deixou de usar. Agora a extensão pega o arquivo quando ele é aberto para tocar e liga à mensagem em que você clicou. Por fim, o áudio sem texto era descartado; agora entra na conversa como \"Áudio: ouça no WhatsApp para transcrever\", e a transcrição chega depois do play. A transcrição em si foi testada com uma fala de verdade: voltou a frase exata em 4 s.",
    onde: "Extensão → WhatsApp (guardar sozinho)",
  },
  {
    id: "nps-resposta-no-whatsapp",
    dia: "2026-11-09",
    tipo: "novo",
    frente: "nps",
    titulo: "Taxa de resposta no WhatsApp, na Análise do NPS",
    texto:
      "Na Análise do NPS, o quadro \"Resposta no WhatsApp\" mostra, de quem recebeu mensagem nossa pelo WhatsApp no período, quantos responderam por lá, pela data da tentativa e com os detratores separados. Hoje está em 11% nos últimos 30 dias (13 de 116). Esse número depende de a conversa ser guardada: é lendo a conversa que a IA marca quem respondeu. Com as conversas voltando a ser guardadas, ele tende a subir.",
    href: "/nps/analise",
  },
  {
    id: "receita-e-jornada-sem-numero-enganoso",
    dia: "2026-11-09",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Estabelecimentos e Jornada sem número que engana",
    texto:
      "Em Estabelecimentos, \"Receita recorrente\" e \"Receita em risco\" mostravam os dois R$ 210, porque só 1 das 244 contas tem plano cadastrado, e parecia que toda a receita estava em risco. Agora, com menos da metade das contas com plano, os dois quadros mostram \"—\" e dizem quantas têm plano e onde cadastrar. Na Jornada, o quadro \"Detratores\" (nota média abaixo de 5 somando as frentes) virou \"Nota média baixa\", para não se confundir com o detrator do NPS, que é nota de 0 a 6.",
    href: "/estabelecimentos",
  },
  {
    id: "dia-a-dia-das-redes",
    dia: "2026-11-09",
    tipo: "novo",
    frente: "redes",
    titulo: "Dia a dia das Redes, como a tabela da Nota do Reclame Aqui",
    texto:
      "Na tela das Redes, abaixo dos números, a linha \"Dia a dia\" mostra o dia de hoje: quantos chegaram, quantos tiveram o 1º contato e quantos fecharam. Num clique abre a tabela dos últimos 14 dias, com os resolvidos, os outros fechamentos (encaminhado, sem contato, sem identificação) e o saldo da fila (chegou menos fechou: positivo, a fila cresceu). Para isso o CW passou a guardar o dia em que cada atendimento fecha, também quando ele é arrastado no quadro; antes só o Encerrar guardava. Os fechamentos de antes de 09/11 aparecem só em parte, e a tabela avisa.",
    href: "/redes-sociais",
  },
  {
    id: "planilha-finaliza-redes",
    dia: "2026-11-09",
    tipo: "correcao",
    frente: "redes",
    titulo: "Fechado na planilha, fechado no CW",
    texto:
      "A leitura da planilha das Redes só criava os atendimentos novos. Quando um atendimento que já estava no CW era marcado como Resolvido, Encaminhado ou Sem contato na planilha, ele continuava aberto aqui, e eram 46 abertos, alguns desde junho. Agora a leitura mostra quantos estão \"a finalizar\", e o Gravar fecha esses junto com os novos, na etapa que a planilha diz, com o registro no histórico. Ela nunca reabre um caso nem troca um fechamento por outro.",
    onde: "Extensão → planilha das Redes → Ler para as Redes",
  },
  {
    id: "respostas-que-funcionam",
    dia: "2026-11-09",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Respostas que funcionam: a nota que veio depois de cada texto",
    texto:
      "Cada vez que uma resposta pronta entra numa conversa pelo atalho do WhatsApp, a plataforma passa a guardar em qual caso foi. Em Respostas prontas, cada texto mostra a nota média que o consumidor deu nos casos avaliados depois dele, com quantas avaliações são. Só conta a avaliação que veio depois do primeiro uso, cada caso uma vez, e o número só aparece com três avaliações ou mais. Começa a juntar dados agora; em algumas semanas dá para ver quais textos ajudam a nota e quais pedem revisão.",
    href: "/base-conhecimento",
  },
  {
    id: "agenda-da-extensao-por-pessoa",
    dia: "2026-11-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "A agenda da extensão também é de cada um",
    texto:
      "Com o dia dividido entre duas pessoas, a agenda da extensão ainda mostrava as atividades de todo mundo. Agora ela segue a mesma regra do Meu dia: as suas, a sua metade das que estão sem responsável e as de quem está ausente. As contagens de pendentes, atrasadas, próximas e concluídas acompanham. Com uma pessoa só recebendo, nada muda.",
    onde: "Extensão → Agenda",
  },
  {
    id: "auditor-no-whatsapp",
    dia: "2026-11-06",
    tipo: "novo",
    frente: "extensao",
    titulo: "Auditor da tratativa no cartão do WhatsApp",
    texto:
      "O cartão do caso no WhatsApp mostrava a etapa e o prazo. Agora mostra também os passos da documentação, em pontinhos (cheios os feitos), e o próximo passo em uma frase, como \"Resposta publicada: peça a avaliação\". O motivo aparece ao parar o mouse em cima. É a mesma trilha da ficha do caso, levada para onde a conversa acontece.",
    onde: "Extensão → cartão do caso no WhatsApp",
  },
  {
    id: "ia-tria-sozinha",
    dia: "2026-11-06",
    tipo: "novo",
    frente: "reclame-aqui",
    titulo: "A IA do dia faz a triagem que ficou para trás",
    texto:
      "Nos casos abertos, o passo que mais travava era o primeiro: \"Há N dias sem triagem: classifique a urgência\". Agora a IA do dia aplica a mesma regra da tela de triagem: lê o título e o relato, acha os critérios e grava Urgente, Alta ou Normal como \"IA do dia\". Dez por rodada, sem mexer no que alguém já triou, e com desfazer. Nos 17 do RA que estavam a triar, a regra dá 7 Urgente (operação parada, dinheiro que não chegou, LGPD), 5 Alta e 5 Normal.",
    href: "/reclame-aqui/triagem",
  },
  {
    id: "plural-sem-parenteses-1105",
    dia: "2026-11-05",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Plural de verdade nos FUPs e no termômetro: \"6 dias úteis sem notícia\"",
    texto:
      "O plural entre parênteses tinha voltado em dois lugares: nos FUPs do Meu dia e no termômetro do cliente. Agora é \"6 dias úteis sem notícia\" e \"2 avaliações anteriores\", e uma conferência nova varre toda a plataforma e a extensão para isso não voltar.",
    href: "/meu-dia",
  },
  {
    id: "atualizacao-em-lote",
    dia: "2026-11-05",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Atualização em lote para quem está sem notícia",
    texto:
      "No Meu dia, ao abrir \"Fazer os FUPs de quem está sem retorno\", os casos sem notícia que têm telefone viram uma lista de disparo pelo WhatsApp. A mensagem de atualização do guia já vem com o nome de cada um. Você aperta Enter em cada conversa. Cada envio registra o contato de atualização no caso, que sai de \"sem notícia\". Quando o dia está dividido entre duas pessoas, a lista é só a sua.",
    href: "/meu-dia",
  },
  {
    id: "vigia-parado-no-sino",
    dia: "2026-11-05",
    tipo: "novo",
    frente: "reclame-aqui",
    titulo: "O sino avisa quando o vigia para",
    texto:
      "O vigia lê o Reclame Aqui a cada 30 minutos, mas, se o Chrome ficasse fechado ou o portal pedisse verificação, ninguém percebia. Agora, depois de mais de 2 horas úteis sem leitura, o sino mostra \"O vigia do Reclame Aqui está parado\", com há quanto tempo e o que fazer: abrir uma página da Cardápio Web no portal e usar Enviar ao CW. Noite e fim de semana não contam.",
    href: "/reclame-aqui",
  },
  {
    id: "rotina-nao-cabe",
    dia: "2026-11-05",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Rotina de hoje: quando não cabe, ela diz por onde ir",
    texto:
      "O que faltava na rotina de hoje somava perto de 17 horas num dia de 8: 79 ligações da cadência, 44 primeiros contatos, cada um com o seu tempo. Nenhuma tela dizia isso com todas as letras, e o cartão parecia impossível. Agora, quando o que falta passa do que resta do expediente, o cartão diz em uma frase que não precisa dar conta de tudo e que é para seguir o Próximo passo, porque a fila já vem na ordem. O plano do expediente, em Tudo, continua mostrando o que cabe e o que fica.",
    href: "/meu-dia",
  },
  {
    id: "desativada-excluida",
    dia: "2026-11-05",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "Reclamação desativada no portal é excluída do CW",
    texto:
      "A desativada ficava marcada: saía da nota e das filas, mas continuava no quadro e nas buscas. Agora o vigia (e o botão Enviar ao CW) a exclui. As atividades abertas dela são concluídas, e o código fica guardado para a próxima leitura do portal ou uma planilha não a trazer de volta. As que já estavam marcadas, como a RA-JJ45, saem na primeira volta do vigia.",
    onde: "Extensão → vigia e Enviar ao CW",
  },
  {
    id: "manter-conectado",
    dia: "2026-11-05",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Manter conectado: a sessão não cai mais todo dia",
    texto:
      "A sessão durava 8 horas fixas depois do login e caía no meio do trabalho, mesmo com a plataforma em uso. Agora ela se renova enquanto você usa. No login há a caixa \"Manter conectado neste navegador\", que vem marcada: com ela, a sessão dura 30 dias. Conta desativada continua caindo na hora, porque cada carga confere a sessão no banco. Num computador emprestado, desmarque a caixa.",
    href: "/login",
  },
  {
    id: "nps-guardado-no-navegador",
    dia: "2026-11-05",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "O Meu dia abre em 2 segundos, não em 45",
    texto:
      "A cada aba nova ou recarga, a plataforma baixava as 5.087 respostas do NPS inteiras, e o Meu dia esperava por elas: medido aqui, a rotina ficava pronta em 45 s. Agora a última lista fica guardada no seu navegador. A tela abre com ela e o servidor manda só o que mudou desde então. Medido de novo: rotina pronta em 2,1 s, com a atualização em 0,3 s. A lista inteira continua sendo relida a cada 30 minutos, e a cópia sai quando você sai da conta.",
    href: "/meu-dia",
  },
  {
    id: "meu-dia-por-pessoa",
    dia: "2026-11-05",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Meu dia de cada um: com duas pessoas, as atividades se dividem",
    texto:
      "O Meu dia contava tudo da operação para quem abrisse, e duas pessoas veriam os mesmos itens. Agora, com duas ou mais pessoas marcadas em Permissões → Recebe atendimentos, cada uma vê o seu dia. O que tem o nome dela é dela. O que está sem responsável (hoje, quase tudo: 365 do RA, 145 das Redes e 869 NPS) se divide ao meio, sempre igual, sem item repetido nem perdido. Quem só lê um módulo não recebe daquela frente. Quem está ausente (Distribuição) passa a fila para quem está. Um link no topo mostra o dia da equipe inteira. Com uma pessoa só recebendo, nada muda. Simulado nos dados reais: 214 do RA, 70 das Redes e 426 NPS para um, 176, 75 e 443 para o outro.",
    href: "/meu-dia",
  },
  {
    id: "caso-rapido",
    dia: "2026-11-04",
    tipo: "novo",
    frente: "extensao",
    titulo: "Caso rápido: Alt+Shift+K em qualquer site",
    texto:
      "Para atualizar um caso sem abrir a plataforma. Alt+Shift+K, de qualquer aba, abre uma janelinha. Digite o protocolo, o nome, o telefone ou o CNPJ, escolha com as setas e Enter. O cartão mostra a coluna, o prazo e a última anotação. Ali mesmo dá para mover de coluna, anotar ou deixar um lembrete para o próximo dia útil. Cada ação só confirma depois que o servidor gravou. Também abre pelo popup do ícone, em Caso rápido.",
    onde: "Extensão → Alt+Shift+K, ou popup → Caso rápido",
  },
  {
    id: "menu-sem-numero-que-assusta",
    dia: "2026-11-04",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Menu: o Meu dia diz o que é de hoje, e o NPS, os detratores atrasados",
    texto:
      "O Meu dia mostrava 559 em vermelho (todos os prazos estourados, de todas as frentes) e o NPS, 548 (ciclos de qualquer nota com o 1º contato atrasado). Números que não dizem por onde começar. Agora o Meu dia mostra a fila de hoje, o mesmo número do cartão Próximo passo, sem vermelho. O NPS mostra os detratores com o 1º contato atrasado (7 hoje), em vermelho só quando há algum. O total de ciclos atrasados continua na dica, ao parar o mouse sobre o número.",
    href: "/meu-dia",
  },
  {
    id: "novidades-linha-do-tempo",
    dia: "2026-11-04",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Novidades: o que dá para usar primeiro, e uma linha por mudança",
    texto:
      "A tela abria com \"247 para você conhecer\", quatro números grandes e os itens separados por frente, cada um com o parágrafo inteiro aberto. Agora começa por Para experimentar (as três novidades mais recentes, com o link) e segue numa linha do tempo: hoje, ontem, esta semana, semana passada e os meses. Cada mudança é uma linha, e o texto abre no clique. O ponto colorido diz o tipo. O que é \"por dentro\" (conferências, build) só aparece quando escolhido no filtro de frentes.",
    href: "/novidades",
  },
  {
    id: "okr",
    dia: "2026-11-04",
    tipo: "novo",
    frente: "plataforma",
    titulo: "OKR: monte o objetivo e acompanhe cada resultado-chave",
    texto:
      "Página nova no menu, em Inteligência. O objetivo, a vigência e os resultados-chave, cada um ligado a uma métrica que a plataforma calcula sozinha: confiança recuperada dos detratores, contatados em até 2 dias úteis, NPS do mês, e voltariam a fazer negócio, nota, solução e resposta do Reclame Aqui. Cada KR mostra o número de hoje contra a meta do mês, os três meses e quanto falta. O OKR do 4º trimestre já vem pronto para salvar. Hoje: 98 detratores elegíveis, 30,6% contatados em até 2 dias úteis, e voltariam em 80,3%.",
    href: "/okr",
  },
  {
    id: "pesquisa-de-confianca",
    dia: "2026-11-04",
    tipo: "novo",
    frente: "nps",
    titulo: "Pesquisa de confiança na ficha do detrator",
    texto:
      "O KR1 do OKR não tinha onde ser registrado. Na ficha de cada detrator há agora três passos: a solução confirmada pelo cliente, a pergunta enviada (com o texto pronto para copiar) e a resposta: Sim, Parcialmente ou Não. A pergunta só destrava depois da confirmação, como o OKR manda. No OKR, a lista diz o próximo passo de cada detrator que ainda não conta.",
    href: "/nps",
  },
  {
    id: "confianca-pela-conversa",
    dia: "2026-11-04",
    tipo: "novo",
    frente: "nps",
    titulo: "A IA registra a pesquisa de confiança pela conversa",
    texto:
      "Quando a pergunta de confiança sai pelo WhatsApp e o cliente responde \"Sim\", \"Parcialmente\" ou \"Não\", a IA do dia grava o envio e a resposta, com desfazer. Resposta longa ou ambígua (\"até que sim, mas…\") fica para quem atende ler. E o que alguém já registrou à mão não é tocado.",
    href: "/meu-dia",
  },
  {
    id: "ia-pelo-relogio-da-extensao",
    dia: "2026-11-04",
    tipo: "novo",
    frente: "extensao",
    titulo: "A IA do dia trabalha com a plataforma fechada",
    texto:
      "A IA do dia só rodava com a plataforma aberta: com ela fechada a maior parte do dia, caiu de 50–75 ações por dia para 6–15. Agora a extensão, que já acorda a cada meia hora para o vigia, pede a rodada logo depois dele, então o que o vigia acabou de gravar já entra. O que ela fez chega num aviso só, e o clique abre o Meu dia para conferir ou desfazer. Dá para desligar nas Opções.",
    onde: "Extensão → Opções → IA do dia com a plataforma fechada",
  },
  {
    id: "fala-do-cliente-vira-atividade",
    dia: "2026-11-04",
    tipo: "novo",
    frente: "plataforma",
    titulo: "\"Deu certo\" e \"vou no Procon\" viram atividade",
    texto:
      "Quando o cliente diz na conversa que funcionou, a IA cria para quem cuida do caso: pedir a avaliação no Reclame Aqui, ou publicar a resposta e pedir, se ainda não houver resposta. Fica de fora a reclamação que já está aguardando avaliação, porque a cadência já cobra. Quando ele cita Procon, advogado ou justiça, nasce uma atividade de alta prioridade. A regra foi testada nas 1.253 mensagens de cliente dos últimos 90 dias: acerta os 7 \"funcionou\" verdadeiros e deixa de fora o relato longo, o \"não deu certo\", o \"veja se deu certo\" e o \"resolveu, porém…\".",
    href: "/meu-dia",
  },
  {
    id: "plano-e-vigia-1104",
    dia: "2026-11-04",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Plano de ação sem a reclamação desativada, e o vigia sem reler à toa",
    texto:
      "O Plano de ação contava a reclamação desativada no portal, que o Índice já tirava: as duas telas davam notas diferentes para a mesma janela. Agora contam igual. E o vigia, que passou a reabrir a reclamação avaliada aqui e não na lista do portal, fazia isso a cada volta, porque a lista atrasa o \"avaliada\" por dias. Agora ela entra na reconferência, com intervalo.",
    href: "/reclame-aqui/plano",
  },
  {
    id: "cobranca-de-area-no-dia",
    dia: "2026-11-04",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Cobrar a área atrasada fica no dia",
    texto:
      "No Meu dia, \"Verificar e cobrar as solicitações às áreas\" mostrava \"Hoje: 0 · 1 fica para os próximos dias\": a cota do plano de recuperação do Reclame Aqui acabava antes de chegar na cobrança, e ela ia para depois mesmo atrasada. Cobrar outra equipe é compromisso, não acumulado: agora fica sempre no dia e não gasta a cota.",
    href: "/meu-dia",
  },
  {
    id: "impacto-em-reais",
    dia: "2026-11-04",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Impacto por tipo e por conta em reais",
    texto:
      "As barras de Impacto mostravam o valor cru, como \"13498.32\" e \"398.22\". Agora aparecem em reais (R$ 13.498), e as outras listas de barras da plataforma escrevem os números no padrão brasileiro. Na extensão, a aba Dossiê ganhou uma linha dizendo o que cada botão faz, no lugar do vazio.",
    href: "/impacto",
  },
  {
    id: "extensao-aba-certa",
    dia: "2026-11-04",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Extensão: a tela é sempre a da aba que você clicou",
    texto:
      "Clicando em duas abas seguidas, NPS e logo Redes, a resposta da primeira podia chegar depois e desenhar por cima: a aba marcada era Redes e a tela, NPS. Cada tela agora espera a resposta do próprio pedido, e resposta velha é descartada. A releitura silenciosa do caso aberto também não puxa mais de volta para o caso quem já saiu dele.",
    onde: "Extensão → abas de baixo e caso aberto",
  },
  {
    id: "texto-certo-para-o-segmento",
    dia: "2026-11-04",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Texto de promotor não aparece mais para detrator",
    texto:
      "Na aba Responder da extensão, para uma cliente com nota 0 e reclamação aberta, o texto sugerido era \"NPS — promotor, pedido de indicação\", que começa com \"Que bom saber que está indo bem por aí\". Agora o texto que diz no título para quem é (promotor, passivo, detrator) só aparece para quem é, e os textos do NPS valem pelo segmento do ciclo, qualquer que seja a categoria da reclamação: para ela vêm o primeiro contato com detrator, o retorno com a solução e o último contato. Também em detalhes: as etapas do NPS aparecem sem os colchetes do cadastro (\"Aguardando Resposta\") em toda a plataforma, e os itens de Projetos mostram \"atualizado em 15/10/2026\", e não 2026-10-15.",
    onde: "Extensão → Responder; NPS; Projetos",
  },
  {
    id: "enviar-ao-cw-pela-pagina",
    dia: "2026-11-04",
    tipo: "novo",
    frente: "extensao",
    titulo: "\"Enviar ao CW\": a página do Reclame Aqui aberta vai para a ferramenta",
    texto:
      "Quando o vigia não consegue ler o portal sozinho (o Cloudflare às vezes barra a leitura em segundo plano), a aba que você abriu passa. Nas páginas da Cardápio Web no Reclame Aqui aparece, no canto de baixo à direita (ao lado do botão do painel CW), o botão \"Enviar ao CW\". Na página de uma reclamação, ele grava ou completa a resposta, a réplica e a avaliação, e marca a reclamação desativada. Na lista de reclamações, diz quantas são novas ou estão atrás no CW e põe as que faltam na fila do vigia. Na página da empresa, manda o painel da nota. Nada é lido sem o clique.",
    onde: "Extensão → páginas da Cardápio Web no Reclame Aqui",
  },
  {
    id: "extensao-detalhes-1104",
    dia: "2026-11-04",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Extensão: agenda compacta com \"amanhã\", e detalhes que confundiam",
    texto:
      "Na Agenda do painel, cada atividade era um cartão com o botão de concluir da largura toda. Agora são duas linhas com \"concluir · amanhã · abrir o caso\", e o \"amanhã\" passa a atividade para o próximo dia útil sem sair do WhatsApp. No NPS, o voltar etapa mostrava \"← N…\" cortado e a etapa aparecia com os colchetes do cadastro (\"[Aguardando Resposta]\"). O telefone saía cru e o prazo do 1º contato continuava aparecendo depois da tentativa. Em \"O que fazer\", a data vinha como 2026-10-29. No Painel e no popup do ícone, \"52 abertos\" ficava embaixo da nota do Reclame Aqui, que tinha 18, e virou \"abertos RA+Redes\".",
    onde: "Extensão → Agenda, NPS, Cliente e Painel",
  },
  {
    id: "promotores-em-lote",
    dia: "2026-11-04",
    tipo: "novo",
    frente: "nps",
    titulo: "1º contato com os promotores em lote, pelo WhatsApp",
    texto:
      "Eram 681 promotores abertos sem 1º contato, todos com telefone e nenhum com tentativa: no ritmo do plano, um mês de fila. No NPS, embaixo da triagem, escolha um dos modelos de promotor das Respostas prontas (depoimento, indicação…), e a lista sai com o nome e a nota de cada um, os mais antigos primeiro. É o mesmo disparo seguro do pedir avaliação: lotes de 10, uma conversa a cada ~40 s no WhatsApp Web, e quem aperta Enter é você. Cada mensagem que sai vira a tentativa do ciclo, conta como 1º contato e marca o que o modelo pediu. Pulado não registra nada.",
    href: "/nps",
  },
  {
    id: "ficha-uma-fileira",
    dia: "2026-11-03",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "A ficha da reclamação com uma fileira de ações",
    texto:
      "A ficha abria com duas fileiras de botões, dez ao todo, e o que se usa em toda reclamação (WhatsApp, área da empresa, página pública, dossiê) se perdia entre eles. Agora fica uma fileira só. Registrar impacto, criar atividade, ver cliente e o estabelecimento foram para o \"Mais\", com o total do impacto e quantas atividades já existem no próprio item.",
    href: "/reclame-aqui",
  },
  {
    id: "analytics-nomes-que-batem",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Analytics e relatório com os nomes e números do portal",
    texto:
      "O Analytics chamava de \"Índice de solução\" (65%) os resolvidos sobre todos os casos, com os canais somados. Ao lado dos 89,5% do portal, parecia erro. Agora o nome é \"Taxa de resolução\", a coluna da tabela é \"Resolvidos / casos\", e as Redes, que não têm nota, mostram \"—\" em vez de 0. No relatório do ciclo, as avaliações dos 12 meses passam a contar a desconsiderada, como o portal: 144, e não 143.",
    href: "/analytics",
  },
  {
    id: "rotina-sem-numero-repetido",
    dia: "2026-11-03",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Meu dia: cada atividade diz o que é de hoje, uma vez só",
    texto:
      "A linha de \"Verificar novos casos\" mostrava os números três vezes: ícones soltos com 5, 32 e 795, a frase \"832 sem 1º contato, 539 fora do prazo\", depois \"39 para hoje · 793 do acumulado ficam para os próximos dias, pelo plano de recuperação\" e, à direita, \"832 itens\". Agora as frentes aparecem com nome (RA 5 · Redes 32 · NPS 795), o atraso só na etiqueta vermelha, \"Hoje: 39 · 793 ficam para os próximos dias\" numa linha curta, e o botão diz \"39 de 832\".",
    href: "/meu-dia",
  },
  {
    id: "botoes-que-se-explicam",
    dia: "2026-11-03",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Botões que dizem o que fazem",
    texto:
      "No Reclame Aqui, o botão de atualizar dizia \"536 · 17:57\": o 536 era a base inteira, Redes junto, num quadro de 390. Virou \"Atualizado 17:57\". \"Filtros 1\" parecia um filtro ligado e era quantos estavam salvos: virou \"Filtros salvos\". No NPS, havia dois \"Período\" um embaixo do outro: o botão de importar virou \"Reimportar do Wootric\", e os filtros de situação, segmento e comentário ganharam separação.",
    href: "/reclame-aqui",
  },
  {
    id: "base-bate-com-o-painel",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Os números do Reclame Aqui batem com o painel do portal",
    texto:
      "A ferramenta contava 120 reclamações e 72 avaliadas nos 6 meses, e o portal 119 e 71. Conferido página a página, eram duas coisas. RA-JJ45LOgFDJoIp5fw está \"Reclamação desativada\" no portal, que não a conta mais, e aqui seguia contando e aparecendo como trabalho. RA-50JTSmmAOFueKwQ9 tinha uma nota 10 que o consumidor nunca deu. Agora reclamação desativada ou com moderação aceita sai da nota e das filas, como a ficha já dizia. E o vigia reabre a reclamação que está avaliada aqui e não lá, desfaz a avaliação inteira, e reconhece a página de reclamação desativada sozinho. Com isso, recebidas, respondidas, avaliadas, solução, voltaria, nota do consumidor e nota batem nas janelas de 6 meses, 12 meses e 3 anos.",
    href: "/reclame-aqui/indice",
  },
  {
    id: "responder-as-que-da",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "\"Responder às 11\" virou \"responder às 9\": só as que ainda dá para responder",
    texto:
      "O próximo passo para a nota contava as reclamações fechadas sem resposta, que já não podem ser respondidas, e prometia 9,1. Agora conta só as abertas da janela de 6 meses: 9, levando a 9,0. Quando o quadro mostra mais, porque alguma é mais antiga que a janela, a frase diz \"que contam nos 6 meses\".",
    href: "/meu-dia",
  },
  {
    id: "agenda-promotores-agrupados",
    dia: "2026-11-03",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Agenda: os prazos dos promotores e as ligações viram uma linha",
    texto:
      "O dia na Agenda listava 25 linhas \"NPS 10 · fulano · 1º contato vence\" e, no fim, 69 ligações da cadência uma a uma, escondendo as atividades e os compromissos. Agora, com 3 ou mais promotores no mesmo dia, vira \"N promotores · 1º contato vence\", na hora do primeiro. Com mais de 5 ligações numa frente, vira \"N ligações da cadência\", que abre o Um por vez do Meu dia. Detratores e neutros continuam um a um.",
    href: "/agenda",
  },
  {
    id: "dashboard-causas-e-atalho",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Dashboard: causas só do Reclame Aqui, atalho do NPS com o que é trabalho, mesmos números do quadro",
    texto:
      "\"Principais causas\" punha os 146 atendimentos das Redes, sem categoria, no topo como \"Não classificado\", com 27%. Agora conta só as reclamações. O atalho \"NPS sem tratativa 3442\" contava as encerradas em lote, que não estão em fila; virou \"NPS sem 1º contato\", com as abertas que ninguém atendeu. E o quadro do Reclame Aqui passou a mostrar recebidas e índice de resposta pelo painel do portal, como o Dashboard: eram 120 numa tela e 119 na outra.",
    href: "/dashboard",
  },
  {
    id: "redes-marcadores-e-segmentos",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "redes",
    titulo: "Redes: sem \"{{first_name}}\" no título, e segmentos que filtram de verdade",
    texto:
      "A automação do Slack às vezes manda a variável sem preencher (\"Cliente {{first_name}} entrou em contato\") ou \"Cliente Outras\". Os dois saem do título e do relato na leitura. Nos segmentos, as linhas com um valor só para todos (Rede: Instagram, Alcance: sem o dado, Estabelecimento: sem vínculo) viraram uma frase no rodapé: clicar nelas não filtrava nada.",
    href: "/redes-sociais",
  },
  {
    id: "vigia-reabre-coluna-contraria",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O vigia reabre a avaliada que está na coluna errada",
    texto:
      "O vigia nunca relia uma reclamação já avaliada, então uma coluna que contradizia a avaliação ficava assim para sempre. Agora, quando a coluna diz uma coisa e a avaliação outra, ele reabre a reclamação no portal e põe a coluna que o portal confirma. As 4 de cancelamento de plano em \"Não resolvido\", com nota 9 e 10 resolvida, vão para \"Avaliado como resolvido\" na próxima leitura.",
    onde: "Extensão → vigia",
  },
  {
    id: "coluna-que-nao-existe",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Arrastar para uma coluna que não existe mais é recusado",
    texto:
      "Uma aba aberta antes de renomear as colunas ainda mostrava \"Não resolvido\", e arrastar para ela gravava uma coluna que o quadro não exibe: a reclamação sumia da vista. Foi assim que 4 reclamações ficaram fora do quadro. Agora os nomes antigos das colunas finais viram o nome de hoje; qualquer outra coluna inexistente é recusada com o pedido de recarregar a página, e o cartão volta para onde estava.",
    href: "/reclame-aqui",
  },
  {
    id: "sino-categorias-propostas",
    dia: "2026-11-03",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "O sino lembra das categorias que a IA propôs",
    texto:
      "As propostas de categoria da IA ficavam esperando sem ninguém lembrar delas: eram 137 em novembro. Agora o sino mostra quantas faltam decidir, com o atalho para a tela de Categorias. Aparece só para administrador, que é quem aceita ou recusa, e não abre pop-up.",
    href: "/reclame-aqui/categorias",
  },
  {
    id: "novidades-por-frente-enxuta",
    dia: "2026-11-03",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Novidades: seis por frente, o resto num clique",
    texto:
      "A tela abria as mais de 220 mudanças de uma vez, e o que entrou hoje se perdia no meio. Agora cada frente mostra as seis mais recentes e as que são novas para você; \"Ver as outras\" abre o resto. Com busca ou filtro, aparece tudo o que bate.",
    href: "/novidades",
  },
  {
    id: "redes-resolvido-de-volta",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "redes",
    titulo: "Redes: os atendimentos resolvidos voltam para a coluna Resolvido",
    texto:
      "Renomear a coluna \"Resolvido\" do Reclame Aqui também renomeou 112 atendimentos das Redes, que sumiram do quadro e da conta de resolvidos. Agora eles aparecem de novo em Resolvido, e renomear uma coluna do Reclame Aqui só mexe nas reclamações.",
    href: "/redes-sociais",
  },
  {
    id: "colunas-avaliadas-renomeadas",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "As colunas \"Avaliado como resolvido\" e \"Avaliado como não resolvido\" valem em todas as contas",
    texto:
      "Quando as colunas finais foram renomeadas, parte da plataforma continuou procurando \"Resolvido\" e \"Não resolvido\". Resultado: as 240 reclamações avaliadas (e as 6 em \"Sem retorno (Resolvido)\") contavam como abertas na fila, no Meu dia e nas cadências; a avaliação lida no portal ia para uma coluna \"Resolvido\" que não existe mais; e arrastar para a coluna nova não marcava a avaliação. Agora cada coluna é reconhecida pelo papel dela, com o nome que você der.",
    href: "/reclame-aqui",
  },
  {
    id: "vigia-corrige-a-coluna",
    dia: "2026-11-03",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "O que a extensão lê no Reclame Aqui corrige o caso na ferramenta",
    texto:
      "A coluna final ficava travada: se o caso estava em \"Não resolvido\" e o portal mostrava avaliado como resolvido (nota 10), o quadro continuava contradizendo o Reclame Aqui — eram 4 assim. Agora, quando a extensão lê a reclamação, a avaliação do portal manda: a coluna vai para a certa, com o nome do seu fluxo.",
    onde: "Extensão → vigia e reclamação aberta no portal",
  },
  {
    id: "telefone-nao-e-empresa",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Telefone não vira nome de empresa",
    texto: "O nome do contato do WhatsApp, quando a pessoa não está na agenda, é o número — e foi gravado como empresa em 3 reclamações (\"+55 66 9925-6119\"). A gravação agora barra isso.",
  },
  {
    id: "next-seguranca-1103",
    dia: "2026-11-03",
    tipo: "correcao",
    frente: "bastidores",
    titulo: "Atualização de segurança do Next.js e de três bibliotecas",
    texto: "O Next.js da plataforma estava numa faixa com falha crítica divulgada (execução de código sem login). Subiu para 16.4.4; nodemailer, zod e fast-uri também foram para as versões corrigidas.",
  },
  /* ---------------- passe a limpo (21/10) ---------------- */
  {
    id: "planilha-das-redes-mkt",
    dia: "2026-10-26",
    tipo: "correcao",
    frente: "extensao",
    titulo: "\"Ler para as Redes\" lê a planilha do marketing direito",
    texto:
      "Na planilha \"[MKT] Fluxo de Atendimento Suporte\" nenhuma das 138 linhas entrava. O Google entrega a aba com o cabeçalho de Data e de Telefone apagado — agora essas colunas são reconhecidas pelo conteúdo. \"Solicitação\" passou a ser o relato (antes a \"Observações\", vazia, tomava o lugar dela). \"DM\", \"Ambos\" e \"Comentário\" no Canal de Contato contam como Instagram — antes cada linha ficava \"sem rede\". O e-mail entra no atendimento, e o STATUS da planilha também: RESOLVIDO entra como Resolvido (não vira atendimento novo na fila), AGUARDANDO RESPOSTA e PENDÊNCIA entram em tratativa.",
  },
  {
    id: "conversas-por-frente",
    dia: "2026-10-26",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Conversas divididas por frente: Reclame Aqui, NPS e Redes Sociais",
    texto: "A tela de conversas ganhou as abas RA, NPS, Redes e Sem vínculo, com a contagem de cada uma. A extensão agora sabe em qual WhatsApp você está logado e guarda o número em cada conversa: o mesmo cliente no WhatsApp do Reclame Aqui e no do NPS e Redes vira duas conversas, em vez de misturar as mensagens numa só. A conversa ligada ao NPS fica no NPS; ligada a caso, na frente do caso; sem vínculo, a do número do Reclame Aqui vai para RA e a do NPS e Redes fica em \"Sem vínculo\", para ligar. Em cima da lista, uma linha diz qual número é de qual frente (\"definir\" na primeira vez). Com o telefone do NPS vindo do portal, a conversa do detrator se liga ao NPS sozinha — e a IA marca quando ele responde.",
    href: "/conversas"
  },
  {
    id: "nps-contatados-pela-data-do-contato",
    dia: "2026-10-26",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "NPS: detratores contatados contam pela data do contato",
    texto:
      "\"Os contatados são independentes do mês, o importante é a data que foi realizado o contato.\" Antes, \"Detratores contatados\" e \"Detratores que responderam\" olhavam só quem respondeu a pesquisa no período — o detrator de setembro contatado em outubro não aparecia em outubro. Agora contam pelo dia do 1º contato e pelo dia da resposta, tenham respondido a pesquisa quando for. Vale na Análise do NPS, no relatório do ciclo e no feito da meta. Embaixo do número continua o SLA: dos detratores que chegaram no período, quantos já têm contato. Em outubro: 42 detratores contatados, 8 responderam.",
    href: "/nps/analise",
  },
  {
    id: "detratores-que-responderam",
    dia: "2026-10-26",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Detratores que responderam ao contato — e a IA lendo a resposta no WhatsApp",
    texto:
      "A Análise do NPS ganhou \"Detratores que responderam\": dos detratores contatados, quantos de fato responderam. Conta a tentativa marcada como respondida, o \"Falei com o cliente\" e o encerramento com retorno (\"Sem retorno\" e \"Sem tratativa\" não contam). Cada tentativa na ficha tem agora o botão \"O cliente respondeu\", que vale a qualquer hora — inclusive depois de virar sem retorno, que é quando a resposta costuma chegar. E a IA do dia faz isso sozinha, como já fazia no Reclame Aqui: numa conversa do WhatsApp ligada ao NPS, se o cliente escreveu depois da tentativa, ela fica \"respondeu\" (com desfazer). Com o telefone vindo do portal, mais conversas se ligam ao NPS sozinhas.",
    href: "/nps/analise",
  },
  {
    id: "telefone-do-nps-pelo-portal",
    dia: "2026-10-26",
    tipo: "novo",
    frente: "extensao",
    titulo: "O NPS ganha o telefone sozinho, pelo portal da Cardápio Web",
    texto:
      "O Wootric não manda telefone nem nome — só o id do estabelecimento. Com uma aba do portal da Cardápio Web aberta no Chrome (não precisa estar na frente), a extensão busca a cada 30 minutos até 120 estabelecimentos de NPS sem telefone, detratores e neutros em aberto primeiro: acha o estabelecimento pelo id, chega ao dono e traz o telefone. Junto vêm o nome da loja e, quando o e-mail de quem respondeu é o do dono, o nome da pessoa no lugar do pedaço do e-mail. Quando quem respondeu tem outro e-mail, o telefone entra marcado como \"do dono\". O que foi digitado à mão não é trocado. A sessão do portal não sai do seu navegador. Com o telefone, o NPS também passa a ser achado pela conversa do WhatsApp. E o botão \"Próximo passo\" não sai mais pela borda da tela quando minimizado.",
    href: "/nps",
  },
  {
    id: "vigia-confere-avaliacoes",
    dia: "2026-10-22",
    tipo: "correcao",
    frente: "extensao",
    titulo: "A avaliação do consumidor chega sozinha — e sempre fecha a coluna",
    texto:
      "\"Teve cliente que avaliou e não contabilizou.\" Eram três coisas. (1) A lista do Reclame Aqui atrasa o \"avaliada\": a Fernanda avaliou às 18:48 e a lista ainda dizia que não; o Vanderson ficou dois dias assim. A extensão confiava na lista e só reabria as reclamações das quatro primeiras páginas de seis em seis horas. Agora ela reabre a página de todas as que esperam avaliação, em rodízio: as quentes (contato ou pedido de avaliação nos últimos 7 dias, ou respondidas há menos de 30) de hora em hora, as outras a cada seis. (2) A avaliação lançada à mão na tela gravava a nota e deixava a reclamação em \"Aguardando avaliação\" — agora vai para Resolvido ou Não resolvido, pela mesma regra do portal, e fica no histórico. (3) O status \"REPLY\" do portal (reclamação com réplica e tréplica) não era reconhecido, e uma réplica nova nessas não chegava ao quadro. A da Fernanda foi corrigida (Resolvido, nota 10); conferidas uma a uma no portal as 133 reclamações abertas daqui, nenhuma outra estava avaliada lá.",
    href: "/reclame-aqui",
  },
  {
    id: "cartao-do-caso-whatsapp",
    dia: "2026-10-22",
    tipo: "novo",
    frente: "extensao",
    titulo: "No WhatsApp, um cartão pequeno com o caso do cliente da conversa",
    texto:
      "Quando a conversa aberta é de um cliente com reclamação em aberto ou NPS em andamento, aparece no canto um cartão de 244 px: a prioridade e o título de cada reclamação (até duas), o prazo e se ainda falta a resposta pública, o NPS com o que falta (1º contato até tal dia ou tentativas feitas) e o aviso de risco de cancelar. Cada linha abre o caso no CW; \"Painel\" abre o painel completo. Usa a mesma consulta que o painel já fazia — não pesa a página. Some com o painel aberto, quando a conversa não tem nada em aberto e quando você fecha (vale para aquela conversa). Arrasta pelo topo, segue o tema do WhatsApp e liga e desliga nas opções.",
    onde: "Extensão → WhatsApp Web, canto da conversa",
  },
  {
    id: "cartao-ra-compacto",
    dia: "2026-10-22",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "O cartão da reclamação no Reclame Aqui ficou bem menor",
    texto:
      "Ele abria com 340 px e tudo de uma vez: resumo do relato, sinais, risco, passo, conta, oito botões. Agora abre compacto, com 272 px: o prazo e a situação, a frase do que fazer, a réplica e a chance de cancelar numa linha cada, e só os botões do momento (Abrir no CW, Falei/Tentei ou Pedir avaliação, Copiar rascunho). O resto está em \"Detalhes\", que lembra a escolha; ao alargar, o cartão se ajusta para não passar da borda da tela. O protocolo não quebra mais em duas linhas.",
    onde: "Extensão → área da empresa do Reclame Aqui, reclamação aberta",
  },
  {
    id: "revisao-da-mensagem-whatsapp",
    dia: "2026-10-22",
    tipo: "novo",
    frente: "extensao",
    titulo: "A extensão revisa a mensagem enquanto você escreve no WhatsApp — numa pílula pequena",
    texto:
      "Ao parar de digitar, aparece acima da caixa de escrita: os erros comuns de português com a troca pronta (\"seje\", \"concerteza\", \"agente vai\" — um clique aplica), o que costuma piorar a relação com o cliente (\"conforme já informado\", \"não é nossa responsabilidade\", \"você deveria\", \"não há o que fazer\", maiúsculas, abreviação), prazo prometido, e — quando o cliente falou em cancelar — a dica para reter, avisando se a mensagem facilita a saída. \"Melhorar com IA\" reescreve com a mesma intenção, lendo a conversa e o que o time aprendeu, e diz o risco da mensagem; nunca afirma que você fez algo que a mensagem não diz, e mensagem boa volta igual. \"Usar este texto\" troca o que está na caixa; nada é enviado sozinho. Refeita no mesmo dia para ficar mínima: uma pílula de 24 px no canto, logo acima da caixa (\"● 2 ajustes\", \"● Reter cliente\" ou só \"✦\"); o balão só abre no clique, com as ações sempre visíveis, e a revisão já vale na primeira tecla. Liga e desliga nas opções da extensão.",
    onde: "Extensão → WhatsApp Web, acima da caixa de escrita",
  },
  {
    id: "menu-nps-por-segmento",
    dia: "2026-10-22",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "O número do NPS no menu diz de quem são os atrasos",
    texto: "Passar o mouse no número do NPS mostrava só \"307 ciclos com o 1º contato fora do prazo\". Agora diz também quantos são detratores, passivos e promotores — hoje, a maior parte é de promotores respondidos há 8 a 30 dias, e os detratores, que mais pedem a ligação, são poucos. A triagem com IA da extensão também passou a usar o que o time aprendeu.",
    href: "/nps",
  },
  {
    id: "sugestao-de-moderacao",
    dia: "2026-10-22",
    tipo: "novo",
    frente: "plataforma",
    titulo: "A ficha avisa quando a reclamação pode caber em moderação",
    texto:
      "Moderada, a reclamação sai da conta da nota — mas achar a candidata dependia de notar caso a caso. Agora, na ficha, o bloco Moderação avisa \"Pode caber moderação\" quando a plataforma consegue sustentar com fato: quem reclama é o consumidor final do restaurante (o pedido não chegou, a loja cancelou), ou o mesmo cliente já abriu outra reclamação do mesmo tema nos 30 dias antes. Um clique abre o registro do pedido com o motivo preenchido. Nunca sugere onde a moderação tiraria nota boa (avaliação positiva). Hoje, nos últimos 12 meses, nenhuma reclamação se encaixa — o aviso vale para as próximas.",
    href: "/reclame-aqui",
  },
  {
    id: "ia-aprende-com-avaliacoes",
    dia: "2026-10-22",
    tipo: "novo",
    frente: "plataforma",
    titulo: "A IA aprende com o resultado das respostas — e usa o que aprende",
    texto:
      "Uma vez por dia, a IA compara as respostas públicas que terminaram em avaliação boa com as que terminaram em ruim, por tema, e guarda o que separa uma da outra — \"Financeiro: as boas dão o prazo exato do estorno e mandam a confirmação\", \"Integração iFood: dizer o que foi testado e ajustado\". Só conteúdo, sem dado de cliente; as regras de forma que o analista já confere ficam de fora. Esses aprendizados — e os das conversas — agora entram nas sugestões de resposta do WhatsApp, no copiloto e, quando você escreve a resposta no Reclame Aqui, aparecem como \"O que costuma funcionar aqui\". Na tela O que a IA aprendeu, a nova fonte Avaliações.",
    href: "/aprendizados",
  },
  {
    id: "negativa-vira-atividade",
    dia: "2026-10-22",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Avaliação negativa vira atividade para hoje",
    texto:
      "Quando uma avaliação chega negativa (pela sua marca, pela IA ou pela nota), nasce uma atividade de prioridade alta para o responsável da reclamação: entender o que pesou, falar com o cliente e ver se cabe moderação — com o que o consumidor escreveu, quando escreveu. Uma por reclamação; desfeita, não volta.",
    href: "/agenda",
  },
  {
    id: "ia-de-cada-pessoa",
    dia: "2026-10-22",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "A IA de cada pessoa trata só as conversas dela",
    texto:
      "A IA do dia roda para quem está com o app aberto e lia as conversas guardadas por todo mundo: desde 13/10, a da Thais anotava nas fichas e recebia lembretes das conversas do WhatsApp do Carlos, e 15 fichas ficaram com duas anotações no mesmo dia. Agora cada pessoa trata só as conversas que guardou, as cobranças das áreas que ela encaminhou e a memória do assistente dela. As anotações duplicadas foram juntadas (ficou a mais completa). E o lembrete de \"vou te retornar\" de uma conversa guardada tarde não nasce mais no passado: vem para agora, dizendo desde quando está devendo.",
    href: "/agenda",
  },
  {
    id: "extensao-nao-atrapalha-copiar",
    dia: "2026-10-22",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Extensão não atrapalha mais selecionar e copiar",
    texto:
      "Selecionar um texto para copiar às vezes falhava e pedia vários cliques. A sugestão de resposta do copiloto, no painel, era redesenhada a cada 15 segundos mesmo igual — a seleção sumia no meio; agora só redesenha quando muda. No WhatsApp, os selos de espera da lista de conversas eram reescritos a cada 3 segundos mesmo iguais; agora só quando mudam. E no Slack, quem copiava uma mensagem levava junto o texto \"CW · Redes\" do botão; agora o rótulo não entra na seleção nem na cópia.",
    onde: "Extensão → painel, WhatsApp e Slack",
  },
  {
    id: "indices-pelo-painel-do-portal",
    dia: "2026-10-22",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Análise e Dashboard mostram os índices do portal",
    texto:
      "O voltaria aparecia 80% e o portal mostrava 79,7%. Os dois estavam certos, cada um no seu momento: o vigia já tinha lido a avaliação de 20/10 da RA-50JTSmmAOFueKwQ9 (nota 10, voltaria), e o painel do Reclame Aqui, lido em 22/10, ainda não a tinha contado — o portal atualiza com até 3 dias de atraso. Tirando ela, a conta daqui bate número por número com o painel, nas janelas de 6 e de 12 meses. Agora, na janela oficial, a Análise e o Dashboard mostram o que o portal publica (avaliadas, resposta, solução, voltaria, nota do consumidor), e um aviso diz quantas avaliações o portal ainda não contou, quais são, e como os índices ficam com elas.",
    href: "/reclame-aqui/analytics",
  },
  {
    id: "graficos-e-carga-21-10",
    dia: "2026-10-21",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Gráficos mais limpos e o NPS chegando 9 vezes menor",
    texto:
      "Nos gráficos de linha, a régua do eixo agora cai em números redondos (0, 10, 20, 30, 40 — antes 9, 19, 28, 37), e o valor do primeiro ponto não fica mais em cima do número do eixo (\"5,8 d\" sobre \"9 d\" no Tempo de resposta). A mini janela dos gráficos abre no meio da tela, longe dos lembretes da Agenda. As respostas do NPS, que a tela pede ao abrir o Meu dia e o NPS, vinham com 2,6 MB sem compressão; agora vêm com 288 kB. E a cobrança que esperava a avaliação fecha quando o cliente avalia no mesmo dia.",
    href: "/reclame-aqui/graficos",
  },
  {
    id: "comparar-ias-no-assistente",
    dia: "2026-10-21",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Assistente: comparar as IAs",
    texto:
      "No Assistente, o botão \"Comparar IAs\" manda a mesma pergunta, com o mesmo contexto, para cada IA configurada (Gemini, Groq, OpenRouter). Um juiz lê as respostas, diz qual é a melhor e por quê, e escreve a síntese — que aparece como a resposta. Embaixo, cada resposta para conferir, com o tempo de cada uma. Groq e OpenRouter recebem o contexto enxuto, para caber no plano gratuito; o erro de cada IA vem em uma frase, sem o código da conta. A ordem de quem responder primeiro agora é calculada (humor pior e espera maior primeiro) e entra no contexto de todas.",
    href: "/assistente",
  },
  {
    id: "avaliacao-positiva-negativa",
    dia: "2026-10-21",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Avaliação positiva ou negativa: você marca, a IA identifica",
    texto:
      "No Meu dia, o placar ganhou \"avaliações negativas\" ao lado das positivas, e clicar em qualquer uma das duas mostra quais foram as avaliações do ciclo. Em cada avaliação (no Meu dia, em qualquer gráfico e na ficha da reclamação) há os botões Positiva e Negativa. A sua marca vale sempre; onde ninguém marcou, vale a da IA, que lê o comentário final do consumidor (agora guardado quando o vigia lê o portal); sem comentário, vale a nota (resolvida ou 9–10 é positiva, não resolvida até 6 é negativa). Clicar de novo na sua marca tira a marca. A IA nunca escreve por cima de quem marcou à mão, e decide pelo que o consumidor disse ao avaliar — não pelo assunto da reclamação.",
    href: "/meu-dia",
  },
  {
    id: "conta-do-mes-pela-reclamacao",
    dia: "2026-10-21",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "A conta do mês é pelo mês da reclamação",
    texto:
      "Uma reclamação de setembro avaliada em outubro entrava na nota de outubro. Agora cada mês (e cada período escolhido) conta as reclamações abertas nele, com a avaliação de cada uma, mesmo vinda depois — a mesma regra do portal. Em outubro foram feitas 13 avaliações, mas só 5 são de reclamações de outubro; as outras 8 voltaram para os meses delas. As avaliações feitas em cada período continuam à vista, só para saber: no Por ciclo (coluna \"Movimento no ciclo\") e na evolução do Índice (grupo \"Movimento · só informativo\"), sem entrar em nenhuma nota.",
    href: "/reclame-aqui/analytics",
  },
  {
    id: "por-ciclo-organizado",
    dia: "2026-10-21",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Por ciclo organizado por mês",
    texto:
      "No Analytics, os ciclos agora ficam agrupados no mês, com a linha do total do mês em cima. À esquerda, o que entra na nota (novas, respondidas, sem resposta, avaliadas, nota média, resolvidas, voltaria — das reclamações do ciclo); à direita, separado e mais apagado, o movimento dos dias (respostas e avaliações feitas no ciclo). No Plano, o \"Por ciclo — feito / meta\" ganhou a regra escrita em cima e o total do mês embaixo.",
    href: "/reclame-aqui/analytics",
  },
  {
    id: "graficos-abrem-mini-janela",
    dia: "2026-10-21",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Clicar no gráfico abre os casos numa mini janela",
    texto:
      "Em Gráficos do RA (as nove séries e as barras do índice do mês), Analytics (evolução, causas, subcategorias, etapas, Por ciclo), Dashboard, Plano, Análise do NPS (evolução, causa raiz, tipo, NPS por ciclo), Causa raiz cruzada e Impacto, clicar numa coluna, ponto ou barra abre uma janela pequena com os casos daquele pedaço — nota, resolvida, data da avaliação e o link de cada um. A janela pode ser arrastada pelo topo e fecha no X ou com Esc. Coluna vazia não abre nada.",
    href: "/reclame-aqui/graficos",
  },
  {
    id: "graficos-de-cancelamento-clicaveis",
    dia: "2026-10-21",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Gráficos de cancelamento abrem os casos",
    texto:
      "Na Análise dos cancelamentos, tudo é clicável: cada cor da barra (ficaram, cancelaram, em aberto) e o nome do motivo ou do assunto, cada cor e cada mês do mês a mês, os canais por onde pediram e quem cancelou. Abre embaixo a lista dos clientes daquele pedaço, com o desfecho, o que disseram e o link de cada reclamação. E o cliente com e-mail no campo do nome passa a aparecer pelo nome de verdade, quando há.",
    href: "/retencao",
  },
  {
    id: "ia-atualiza-a-ficha",
    dia: "2026-10-21",
    tipo: "novo",
    frente: "plataforma",
    titulo: "IA atualiza a ficha do caso e do NPS pela conversa",
    texto:
      "A IA lia a conversa, anotava e criava atividade, mas a ficha ficava parada. Agora, a cada conversa lida, ela registra no caso o contato do dia (falou ou tentou), o pedido de avaliação feito no WhatsApp, a validação quando o cliente diz que resolveu (ou que não), o risco de cancelamento quando ele pede para cancelar e a causa raiz que estiver vazia (só do catálogo). No NPS, a etapa sai de \"Novo\" quando o cliente responde, e entram \"resolveu depois do contato\", risco, causa e avaliação pedida. Uma vez por dia, cada item com desfazer. A nota do portal e a da pesquisa não mudam: são do cliente.",
    href: "/agenda",
  },
  {
    id: "ia-le-com-contexto",
    dia: "2026-10-21",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "IA lê a conversa de hoje sabendo o que veio antes",
    texto:
      "A IA lia só as mensagens do dia. A Fernanda mandou \"CSC V DONADIO FILIAL\" — o dado que pedimos na véspera para resolver a reclamação dela — e a IA respondeu que a conversa \"não tratava da reclamação\". Agora ela recebe as últimas mensagens dos 7 dias anteriores como contexto (sem anotar delas): a mesma conversa passa a ser lida como da reclamação, com o retorno \"confirmar recebimento e pedir o ID\". Também corrigida a frase \"da reclamação ligado\".",
    href: "/agenda",
  },
  {
    id: "avaliada-vai-para-final",
    dia: "2026-10-21",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Reclamação avaliada não fica mais parada no meio do quadro",
    texto:
      "Quatro reclamações estavam avaliadas no Reclame Aqui e ainda em \"Aguardando avaliação\" ou numa coluna da operação: quando o status lido do portal vinha num texto que a ferramenta não reconhecia, a coluna não andava. Agora a avaliação leva a reclamação para Resolvido ou Não resolvido, conforme o consumidor marcou. As quatro foram corrigidas e nenhuma outra sobrou assim.",
    href: "/reclame-aqui",
  },
  {
    id: "proposta-de-causas-volta",
    dia: "2026-10-21",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Proposta do catálogo de causas voltou a carregar",
    texto:
      "A tela de causas raiz pedia a proposta tirada da base e recebia erro: o servidor tentava mandar junto a regra de texto de cada causa, que não atravessa para a tela. A regra fica no servidor e a proposta chega inteira.",
    href: "/causas-raiz",
  },
  /* ---------------- plataforma: cancelamento e retenção (20/10) ---------------- */
  {
    id: "cancelado-por-outro-setor",
    dia: "2026-10-20",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Cancelado por outro setor: entra no total, fora da retenção",
    texto:
      "O indicador Cancelamentos mostra agora o total de quem saiu, e diz quantos foram pelo atendimento, por outro setor e no prazo do 1º contato. Novo indicador Por outro setor: cancelados pelo Financeiro, Comercial, Suporte… — lidos no texto (\"cancelado por falta de pagamento\", \"o financeiro cancelou\") ou de quem já chegou cancelado. Em cada cliente, \"Outro setor…\" marca à mão, com o setor. Só os cancelados pelo atendimento entram na taxa de retenção.",
    href: "/retencao",
  },
  {
    id: "ia-erros-21-10",
    dia: "2026-10-21",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "IA: lembretes que não faziam sentido",
    texto:
      "Quatro erros da IA, achados no que ela fez nas últimas 30 horas: lembrete do Slack para responder a você mesmo (agora as suas mensagens não contam, a pergunta que você já respondeu na conversa também não, e o lembrete aberto fecha quando você responde); promessa de mandar o link com o link na mesma mensagem virando retorno para 27/10 (o número saiu do próprio link); cobrança criada e fechada no mesmo minuto porque o caso estava em \"Aguardando avaliação\" (agora só fecha o caso finalizado depois do lembrete); e CNPJ e e-mail nos pontos importantes da anotação (agora o código tira). Os estragos foram desfeitos e as duas cobranças reabertas.",
    href: "/agenda",
  },
  {
    id: "erros-da-extensao",
    dia: "2026-10-21",
    tipo: "novo",
    frente: "extensao",
    titulo: "Erros da extensão aparecem na plataforma",
    texto:
      "Quando algo quebra na extensão — no WhatsApp, no Reclame Aqui, no Slack ou no fundo —, o erro vai para Configurações → Integrações → Erros da extensão, com quantas vezes aconteceu, a última vez e a pilha. Sem dado de cliente. Antes ninguém ficava sabendo. Recarregue a extensão para valer.",
    href: "/configuracoes/integracoes",
  },
  {
    id: "conversas-com-nome",
    dia: "2026-10-21",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Conversas guardadas com o nome do cliente",
    texto:
      "35 de 50 conversas guardavam o telefone ou um texto da tela do WhatsApp (\"clique para mostrar os dados do contato\", \"Conta comercial\") no lugar do nome — por isso a IA anotava \"conversa com +55 85…\". 37 ganharam o nome da ficha ligada ou do cumprimento; daqui em diante, a IA grava o nome quando o acha. O reparo de 09/10 também foi aplicado: 39 mensagens tiradas da conversa errada (todas com cópia na certa) e duas ações da IA desfeitas.",
  },
  {
    id: "ia-aprende-com-as-conversas",
    dia: "2026-10-21",
    tipo: "novo",
    frente: "plataforma",
    titulo: "A IA aprende com as suas conversas",
    texto:
      "A cada duas horas a IA lê as suas respostas aos clientes no WhatsApp e as conversas do Slack e guarda o que vale como conhecimento geral — como resolver um problema que se repete, um recurso que o sistema tem ou não tem, uma integração instável, o jeito de explicar que funcionou. Documento, contato, senha, cartão e assunto privado (salário, saúde) nunca saem daqui. Ao ler a próxima conversa, ela recebe o que tem a ver com o assunto. Em Conhecimento → O que a IA aprendeu você vê tudo e esquece o que não quiser.",
    href: "/aprendizados",
  },
  {
    id: "ia-tags-e-anotacoes",
    dia: "2026-10-21",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "IA: tags certas, uma anotação por dia e o pedido de cancelamento virando atividade",
    texto:
      "A IA passou a pôr e tirar tags sozinha, com o motivo no histórico do caso: Cancelamento de plano, Reincidente (mesmo cliente em 90 dias), Risco de nota baixa e Possível avaliação positiva (só enquanto não há avaliação). Na primeira passada saíram 108 \"Possível avaliação positiva\" e 28 \"Risco de nota baixa\" de reclamações já avaliadas. A anotação da conversa virou uma por caso por dia, reescrita quando chega mensagem nova (antes eram duas ou três, e o que o cliente dizia à tarde não era lido). Quando a conversa traz pedido de cancelamento, nasce uma atividade de retenção para hoje.",
    href: "/reclame-aqui",
  },
  {
    id: "quadro-filtros-e-explicacoes",
    dia: "2026-10-21",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "Quadro e lista: filtros de avaliação e o que cada coisa quer dizer",
    texto:
      "O seletor de situação ganhou grupos e seis recortes novos: pedir avaliação (respondidas dos últimos 12 meses sem avaliação), avaliadas com nota até 6, não resolvidas, não voltariam, avaliação desconsiderada e sem estabelecimento vinculado — cada um com quantas há e, ao passar o mouse, o que quer dizer e quanto pesa na nota. No quadro, o nome de cada coluna explica o que ela significa e quando o vigia mexe (ou não) nela.",
    href: "/reclame-aqui",
  },
  {
    id: "vigia-atualiza-de-verdade",
    dia: "2026-10-20",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Reclamação que não atualizava",
    texto:
      "Quatro motivos, todos corrigidos: a réplica do consumidor numa reclamação já respondida nunca era buscada (a lista do portal não diz que houve réplica) — agora as respondidas e sem avaliação são reabertas a cada 6 horas; a volta comum lia só a primeira página — agora lê as quatro primeiras; a réplica não movia a reclamação que estava numa coluna da operação (\"Em tratativa\") — agora move, se for mais nova que a última mexida no caso; e a reclamação que entrou pela planilha com outro número não era vista como atrasada. Quando o vigia grava, a plataforma aberta recarrega o quadro na hora. Recarregue a extensão para valer.",
    onde: "Extensão → vigia do Reclame Aqui",
  },
  {
    id: "meta-com-plano-e-nota-exata",
    dia: "2026-10-20",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "Meta com plano e prazo, e a nota exata",
    texto:
      "Na Calculadora, \"O que falta para uma nota\" ganhou o plano até uma data (fim do mês, 15 ou 30 dias, fim do próximo mês ou o dia que você escolher): quantas respostas por dia útil, quantas avaliações nota 10 por semana, quantas reclamações respondidas já dá para pedir avaliação e se o ritmo das últimas 8 semanas chega lá. A nota passou a vir exata, com seis casas (8,770465) — antes a calculadora partia da nota já arredondada e mostrava 8,80. O mesmo vale no Índice, no Analytics e no Plano de ação.",
    href: "/reclame-aqui/calculadora",
  },
  {
    id: "botao-cancelamento",
    dia: "2026-10-20",
    tipo: "novo",
    frente: "reclame-aqui",
    titulo: "Cancelamento marcado na própria reclamação",
    texto:
      "Na ficha e numa coluna da lista do Reclame Aqui: \"O cliente solicitou o cancelamento?\" → \"Foi cancelado ou retido?\" → \"Foi por outro setor e dentro da SLA de 24h úteis?\" (se sim, qual setor). Grava na hora, dá para mudar sempre, e a reclamação entra na Retenção. Na Retenção, \"Faltou alguém?\" adiciona pelo protocolo ou pelo link.",
    href: "/reclame-aqui",
  },
  {
    id: "analise-dos-cancelamentos",
    dia: "2026-10-20",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Análise dos cancelamentos e dados corrigidos",
    texto:
      "A Retenção ganhou a análise: por que pedem para cancelar (lido do que o cliente escreveu) e em qual motivo mais se perde, a retenção mês a mês, por onde pediram, quem cancelou e quanto tempo leva do pedido ao cancelamento. A conta passou a ler a nossa resposta pública e os comentários do caso (\"lamentamos o cancelamento do seu plano\", \"realizou o cancelamento\") — achou 17 cancelamentos que contavam como retidos e corrigiu 9 marcações que diziam retido contra a nossa própria resposta. \"Voltaria a fazer negócio\" deixou de valer como retido sozinho.",
    href: "/retencao",
  },
  {
    id: "quem-queria-cancelar",
    dia: "2026-10-20",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Quem queria cancelar, com a frase de cada um",
    texto:
      "A lista da Retenção virou \"Quem queria cancelar\": cada cliente mostra quando pediu, por onde (Reclame Aqui, Redes, NPS ou WhatsApp) e com que palavras, e embaixo por que ficou ou saiu. Quem não pediu e já chegou cancelado aparece dito assim. Uma pergunta nossa na conversa (\"Você deseja cancelar o módulo?\") deixou de contar como pedido do cliente.",
    href: "/retencao",
  },
  {
    id: "retencao-corrigida",
    dia: "2026-10-20",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Retenção com os números certos",
    texto:
      "Enquanto não cancelou, o cliente conta como retido — saíram o \"em aberto\" e a coluna \"Pediram\". O mesmo cliente que reclamou com CPF numa e só com e-mail na outra aparecia duas vezes (o Eduardo Lino); agora é um só, e quem pede de novo depois de marcado retido volta a pedir atenção em Em risco. Quem chegava pela conversa do WhatsApp aparecia com o telefone no lugar do nome e sem o protocolo; agora vem com o nome e o caso. O cartão de chance dizia \"pediu para cancelar\" de quem só citou o concorrente e de quem foi marcado \"não é cancelamento\", e mostrava clientes já marcados retidos — corrigido. A leitura da reclamação e da conversa passou a achar cancelamentos que escapavam (\"considerando cancelar\", \"estou cancelando\", \"cancelei minha renovação\", \"fiz o cancelamento\", \"cancelado por falta de pagamento\"), sem confundir pedidos cancelados do restaurante.",
    href: "/retencao",
  },
  /* ---------------- plataforma: IA do dia (09/10) ---------------- */
  {
    id: "termometro-do-cliente",
    dia: "2026-10-09",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Termômetro do cliente: satisfação de 0 a 10 e a avaliação que ele daria hoje",
    texto:
      "Cada reclamação e cada NPS ganham um termômetro: a satisfação de agora na régua do NPS (0 a 10, promotor, neutro ou detrator), a nota que o cliente daria se avaliasse hoje e as chances de marcar \"resolvido\" e \"voltaria a fazer negócio\" — com o porquê e os fatos da conversa que pesaram. Sai de duas leituras: os sinais (o humor das últimas falas, quanto tempo ele espera resposta, retorno prometido atrasado, resposta pública) e a IA, que lê o relato, a conversa e o histórico de avaliações do próprio cliente e da operação. A previsão parte do que é real: conferida contra as avaliações que já existem com conversa guardada, errou em média 0,4 ponto na nota (antes da calibragem, 2,4) e acertou o \"resolvido\" nas 5 — amostra pequena, ainda sem nenhum detrator; a conta segue sendo conferida a cada avaliação nova. Cada medição fica guardada: o cartão mostra a evolução. A IA do dia mede sozinha quando a conversa anda; dá para medir na hora no cartão da ficha ou clicando na satisfação no cabeçalho da extensão. O assistente também passa a saber a satisfação de cada cliente.",
    href: "/reclame-aqui",
  },
  {
    id: "slack-guardado-no-caso",
    dia: "2026-10-09",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "O que pedem no Slack fica guardado e vai para o caso certo",
    texto:
      "As mensagens do Slack para você (conversa direta e menção) viravam só um lembrete solto. Agora ficam guardadas por 14 dias — o assistente lê o texto inteiro quando você pergunta — e, quando citam um protocolo (RA-…) ou o nome completo de um cliente com caso aberto, o lembrete nasce ligado ao caso, com o protocolo no título, e aparece na ficha dele.",
    href: "/agenda",
  },
  {
    id: "assistente-le-suas-conversas",
    dia: "2026-10-09",
    tipo: "novo",
    frente: "plataforma",
    titulo: "O assistente lê as suas conversas, combinados e o Slack",
    texto:
      "\"Verifique minhas últimas mensagens\" era respondido com \"não possuo acesso ao histórico\". Agora cada pergunta leva junto a memória do seu trabalho: as conversas do WhatsApp guardadas nos últimos 3 dias (já sem mensagens de outra conversa e com o nome certo de cada cliente), a que reclamação ou NPS cada uma está ligada, quem está esperando quem e há quanto tempo, o humor do cliente, os combinados e lembretes em aberto, o que pediram a você no Slack e o que a IA já fez hoje. Quando a pergunta é sobre mensagens ou cita um cliente, as falas vão inteiras. Na extensão, vão também as mensagens que estão na tela — mesmo as que ainda não foram guardadas — e, se for um NPS, a nota, o comentário, as tentativas e as anotações do ciclo.",
    href: "/assistente",
  },
  {
    id: "e-este-funciona",
    dia: "2026-10-09",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O \"É este\" do contato passa a valer de verdade",
    texto:
      "O botão gravava o vínculo e a tela, muitas vezes, não mudava. Três motivos: o WhatsApp mostra parte dos celulares sem o nono dígito (\"85 9901-1757\") e o cadastro com ele, e o vínculo era procurado só na forma exata; o ciclo de NPS escolhido só era achado pelo e-mail, e resposta sem e-mail ficava de fora; e os nomes da lista vinham cortados (\"RA-NsdEChv5c5jf34…\"), sem deixar ver qual era o certo. Agora o número vale com ou sem o 9 (os vínculos antigos continuam valendo), o NPS escolhido é achado pelo próprio ciclo, e cada candidato mostra o nome e o detalhe em até duas linhas, com o texto inteiro ao passar o mouse.",
    onde: "Extensão → WhatsApp → Quem é este contato?",
  },
  {
    id: "whatsapp-nao-e-rede-social",
    dia: "2026-10-09",
    tipo: "correcao",
    frente: "redes",
    titulo: "WhatsApp não é mais \"rede social\"",
    texto:
      "Num chat do WhatsApp, a extensão oferecia \"Cadastrar caso\" e \"Já está em Reclame Aqui, ainda não em WhatsApp · Cadastrar aqui\" — e o caso nascia em Redes Sociais com o canal WhatsApp, que não existe na operação. O WhatsApp é onde a gente atende. Agora o painel não oferece mais isso no WhatsApp, a plataforma recusa caso de rede social com origem WhatsApp, e a triagem, a captura do Slack (que tratava \"zap\" e links wa.me como rede) e os segmentos das Redes ficam com Instagram, Facebook e ManyChat. Não havia nenhum caso assim na base.",
    href: "/redes-sociais",
  },
  {
    id: "o-que-eu-fiz-hoje-no-assistente",
    dia: "2026-10-09",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "\"O que eu fiz hoje\" saiu do Meu dia e foi para o balão do assistente",
    texto:
      "A lista do que a IA fez ocupava um bloco do Meu dia. Agora mora no botão do assistente, no canto da tela: uma aba \"O que eu fiz hoje\", na voz dele — \"Lembrei\", \"Anotei\", \"Fechei\", \"Completei\", \"Registrei\" —, com desfazer em cada linha. Clicar numa linha abre o caso ou o NPS numa mini janela, sem sair da tela. Quando ela faz algo novo, o botão ganha um número e um aviso discreto por rodada (\"Fiz 3 coisas por você · Ver o que fiz\"), no lugar de um aviso por ação; com uma coisa só, o aviso ainda traz o \"Desfazer\". Na página do assistente, a mesma lista fica ao lado da conversa.",
    onde: "Botão do assistente → O que eu fiz hoje",
  },
  {
    id: "conversa-nao-mistura-clientes",
    dia: "2026-10-09",
    tipo: "correcao",
    frente: "extensao",
    titulo: "A conversa de um cliente não entra mais na de outro",
    texto:
      "Ao trocar de conversa no WhatsApp, por um instante o painel já estava no contato novo e a tela ainda mostrava as mensagens do anterior — e a gravação automática guardava essas mensagens no cliente errado. Foi assim que a conversa do Fabiano (maquininha Point Smart) entrou na do Eduardo (bloqueio do WhatsApp), e a IA anotou o assunto de um na ficha do outro; na base, 5 das 32 conversas tinham mensagens de outra. Agora a extensão só grava quando a tela e o painel apontam o mesmo contato, e a plataforma confere o autor de cada mensagem do cliente: o lote com mensagem de outro número é recusado inteiro, sem aviso — a gravação seguinte, já com a tela certa, guarda.",
    onde: "Extensão → WhatsApp → conversa guardada sozinha",
  },
  {
    id: "ia-cliente-e-segmento-certos",
    dia: "2026-10-09",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "A IA confere o cliente e o assunto antes de anotar, e lembra do retorno",
    texto:
      "Antes de anotar a conversa do dia, a IA agora recebe quem é o cliente e a que a conversa está ligada — a reclamação (com o título e o relato) e/ou o NPS (com a nota e o comentário) — e diz se a conversa é mesmo com ele, de qual dos dois ela trata e se há o que guardar. A anotação vai para o lugar certo: conversa sobre a nota da pesquisa vai no NPS, sobre a reclamação vai na ficha dela. Conversa que mistura outra pessoa, que trata de outro assunto ou que só tem \"bom dia\" e \"ok\" não vira anotação, e só é lida de novo quando chega mensagem nova. Sem IA, nada é anotado. E quando alguém ficou de dar retorno, nasce o lembrete — \"Retornar a Eduardo: …\" para você, \"Cobrar Eduardo: …\" para o cliente —, que fecha sozinho quando a conversa anda.",
    href: "/meu-dia",
  },
  {
    id: "nome-nunca-e-o-telefone",
    dia: "2026-10-09",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "O nome do cliente nunca é o número nem o texto da tela",
    texto:
      "Quando o contato não está salvo na agenda, o WhatsApp mostra o número no lugar do nome — e a IA preencheu nome e empresa de quatro reclamações com \"+55 83 9394-3375\" e afins. Agora o nome só vem de nome de gente: o da agenda, o da ficha ou o que você usa na conversa (\"Boa tarde, Eduardo!\"), e só quando a conversa chama um nome só. Lembretes e anotações também passam a chamar o cliente por esse nome. Nada da conversa de outro cliente entra na ficha — nem o CNPJ, nem o 1º contato.",
    href: "/reclame-aqui",
  },
  {
    id: "ia-combinado-dos-dois-lados",
    dia: "2026-10-09",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Lembrete do que você promete e do que o cliente fica de mandar",
    texto:
      "A IA só lembrava do combinado com dia (\"te ligo amanhã às 10h\"). Agora lembra também do que fica no ar, dos dois lados da conversa do WhatsApp. Quando você escreve \"vou verificar e te retorno\" ou \"deixa eu ver aqui\", nasce \"Retornar a Ana: você disse ‘vou verificar…’\" com prazo de 2 horas úteis. Quando o cliente escreve \"te mando o CNPJ\" ou \"vou testar e te falo\", nasce \"Cobrar Ana: ficou de ‘te mando o CNPJ’\" para o dia útil seguinte. Os dois se fecham sozinhos: o seu quando você responde na conversa, o do cliente quando ele manda mensagem. Se a resposta já veio antes da IA ler, o lembrete nem nasce.",
    href: "/meu-dia",
  },
  {
    id: "ia-pontos-importantes",
    dia: "2026-10-09",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "A anotação do dia traz os pontos importantes da conversa",
    texto:
      "O resumo que a IA grava na ficha do caso ou do NPS era um parágrafo. Agora vem com \"Pontos importantes\" em tópicos — valor, prazo, documento, decisão, o que o cliente pediu ou aceitou —, para achar o que importa sem reler a conversa.",
    href: "/meu-dia",
  },
  {
    id: "ia-completa-a-ficha",
    dia: "2026-10-09",
    tipo: "novo",
    frente: "plataforma",
    titulo: "A IA completa a ficha e registra o 1º contato pela conversa",
    texto:
      "Com a conversa do WhatsApp vinculada a um caso, a IA preenche o que está vazio na ficha — nome do contato, telefone, e-mail, CPF ou CNPJ escrito pelo cliente — sem trocar o que já estava preenchido. E, quando o caso ou o NPS ainda não tem 1º contato, registra a etapa pela primeira mensagem sua: \"falei com o cliente\" se ele respondeu depois, \"tentativa\" se ainda não. Cada coisa aparece em \"O que eu fiz hoje\", no balão do assistente, com desfazer, e desfazer devolve a ficha e a etapa como estavam.",
    href: "/meu-dia",
  },
  {
    id: "ia-chaves-na-tela",
    dia: "2026-10-09",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Configurações mostra quais chaves de IA faltam e onde criar",
    texto:
      "O cartão da IA só avisava da chave da Anthropic. Agora lista as quatro — Gemini, Groq e OpenRouter (gratuitas) e Anthropic (paga, opcional) — com o que já está configurado, o link para criar cada uma e o nome da variável que vai na Vercel. Sem Groq nem OpenRouter, avisa que não há reserva gratuita quando o Gemini entra em fila.",
    href: "/configuracoes",
  },
  {
    id: "testar-cada-chave-de-ia",
    dia: "2026-10-09",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Testar cada chave de IA em Integrações",
    texto:
      "Em Configurações → Integrações, cada IA com chave ganha um botão Testar (e há o Testar todas). Ele chama aquela IA sozinha — fora da fila de reserva, que escondia a chave quebrada atrás da que funcionava — e mostra em quanto tempo respondeu, qual modelo respondeu e a resposta, ou o erro dela em português: chave recusada, cota do dia, modelo que saiu do ar. O teste manda só uma frase de exemplo, nenhum dado de cliente. Chave nova colocada na Vercel só vale depois do próximo deploy.",
    href: "/configuracoes/integracoes",
  },
  {
    id: "openrouter-roteador-gratuito",
    dia: "2026-10-09",
    tipo: "correcao",
    frente: "bastidores",
    titulo: "Groq e OpenRouter voltam a responder, e modelo que sai do ar é trocado sozinho",
    texto:
      "Os modelos que a plataforma pedia ao Groq (Llama 3.3 70B) e ao OpenRouter (Llama 3.3 70B gratuito) saíram do ar: com as chaves novas, toda chamada voltaria com \"o modelo não existe mais\". Testado com as chaves de verdade: o Groq passa a usar o GPT-OSS 120B (0,6 s) e o OpenRouter o Nemotron Super gratuito (cerca de 2 s), com o Gemma 4 de reserva na mesma chamada. E, para não parar de novo quando a lista girar, um modelo que sai do ar agora é trocado sozinho pelo primeiro que serve na lista do próprio provedor — só gratuitos no OpenRouter, nunca transcrição ou moderação.",
    href: "/configuracoes/integracoes",
  },
  /* ---------------- plataforma: meu dia ---------------- */
  {
    id: "meu-dia-modo-foco",
    dia: "2026-10-07",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Meu dia em modo foco",
    texto:
      "O Meu dia abria com doze blocos antes da lista de tarefas. Agora abre no Foco: o próximo passo, o placar, as metas de hoje e a rotina — o que leva a terminar o dia. O que move a nota, as metas do ciclo, o plano do expediente, o checkpoint e o fim do dia ficam no \"Tudo\", no canto do título, ou no botão ao fim da rotina. A escolha fica guardada no navegador.",
    href: "/meu-dia",
  },
  {
    id: "ia-do-dia-comandos",
    dia: "2026-10-08",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Peça à IA em palavras: lembrete, anotação e “concluí”",
    texto:
      "No assistente (na tela dele ou no balão de qualquer tela), escreva o que precisa e ele faz, em vez de explicar como: \"me lembra de ligar pro João amanhã às 10h\" cria a atividade com dia e hora; \"anota no RA-… que o cliente aceitou o desconto\" grava a anotação na ficha; \"concluí o retorno da Ana\" fecha a atividade aberta que bate com o texto — e, se houver mais de uma parecida, pergunta qual. Tudo entra em \"O que a IA fez hoje\", com desfazer. O que termina em interrogação continua sendo pergunta.",
    href: "/assistente",
  },
  {
    id: "ia-do-dia",
    dia: "2026-10-08",
    tipo: "novo",
    frente: "plataforma",
    titulo: "A IA do dia: lembra, anota e fecha o que você já fez — com desfazer",
    texto:
      "A IA passa a trabalhar sozinha enquanto a plataforma está aberta, a cada poucos minutos. Ela cria lembretes do que pedem a você no Slack (conversa direta ou menção, lida pela extensão com o Slack aberto), dos combinados e pedidos no WhatsApp e, depois de cada reunião do Google Agenda (com outros convidados ou videochamada — os blocos do plano do dia não contam), um para anotar o que ficou combinado. Fecha sozinha a atividade que um fato mostra que foi feita: o retorno combinado quando você responde na conversa, a cobrança à área quando a área retorna, o follow-up quando você registra contato no caso. E anota na ficha do caso ou do NPS o resumo da conversa do dia no WhatsApp. Cada coisa aparece num aviso discreto com \"Desfazer\", e o Meu dia lista tudo o que ela fez hoje. O que você desfaz não volta, e nada é enviado para cliente ou para o Slack.",
    href: "/meu-dia",
  },
  {
    id: "expediente-com-intervalo",
    dia: "2026-10-08",
    tipo: "novo",
    frente: "plataforma",
    titulo: "O expediente desconta o intervalo",
    texto:
      "O expediente agora tem intervalo (12h às 13h por padrão, ajustável em Processos → Expediente, ou desligado). Dentro dele o relógio dos prazos para — 4h úteis a partir das 10h vencem às 15h, e não às 14h —, o plano do dia não encaixa trabalho no almoço e o tempo disponível do dia já vem sem ele. A extensão segue a mesma conta, porque recebe os prazos do servidor.",
    href: "/processos",
  },
  {
    id: "plano-de-recuperacao-corta-o-dia",
    dia: "2026-10-08",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "O plano de recuperação passa a valer para o dia e para a fila",
    texto:
      "A cota do plano cortava só o que estava fora do prazo, e tudo o que estava no prazo entrava inteiro: com as respostas recentes do NPS, a fila seguia com mais de 300 itens e o plano não mudava o dia. Agora a cota vale para a frente inteira — no prazo e fora, na ordem da fila (atrasado e crítico primeiro). A fila do Um por vez, o próximo passo, a rotina e o plano do expediente usam o mesmo corte: hoje a fila foi de 334 para 34 itens. O que não cabe aparece como \"fica para os próximos dias\", contado; a cota de cada frente se ajusta no próprio plano.",
    href: "/meu-dia?configurar=recuperacao",
  },
  {
    id: "assistente-nota-so-do-ra",
    dia: "2026-10-08",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "O assistente calcula a nota do Reclame Aqui só com o Reclame Aqui",
    texto:
      "O assistente montava a janela da nota com todos os atendimentos, inclusive os das Redes Sociais: dizia 132 reclamações, 89,4% de resposta e sem o selo, enquanto as telas e o portal dizem 129, 91,5% e RA1000 — e calculava 17 avaliações para chegar a 9, quando a Calculadora diz 13. Agora a conta é a mesma em toda parte.",
    href: "/assistente",
  },
  {
    id: "cartao-mostra-o-cliente",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "redes",
    titulo: "O cartão do quadro mostra o cliente quando não há empresa",
    texto:
      "Atendimento sem estabelecimento aparecia no quadro como \"· Instagram\", com o ponto solto e sem nome. Agora o cartão mostra o cliente no lugar da empresa — \"Janaina · Instagram\".",
    href: "/redes-sociais",
  },
  {
    id: "verbo-no-numero-certo",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "O verbo acompanha o número",
    texto:
      "O plural já estava certo no substantivo, mas o verbo ficava no plural: \"1 categoria aparecem\", \"1 conta estão marcadas\", \"1 nota foram recusadas\". Corrigido em Processos, no assistente, no Wootric e na importação de conversa.",
  },
  {
    id: "recebe-atendimentos",
    dia: "2026-10-07",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Só recebe atendimento quem está marcado para receber",
    texto:
      "Em Configurações → Permissões, cada pessoa tem a chave \"Recebe atendimentos\", desligada por padrão. Só quem está marcado aparece como responsável nas fichas, no quadro, na agenda e na nova reclamação, e como destino na distribuição. Antes a distribuição oferecia qualquer conta ativa — inclusive a de teste, que acabou com três reclamações reais. Desmarcar não tira nada de ninguém: o que já está com a pessoa continua.",
    href: "/configuracoes/permissoes",
  },
  {
    id: "distribuicao-fora-do-menu",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Distribuição do time saiu do menu lateral",
    texto: "A tela continua em Configurações → Distribuição e ausências, para quando for preciso redistribuir uma fila ou marcar férias.",
    href: "/configuracoes",
  },
  {
    id: "next-16-3-8",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "bastidores",
    titulo: "Next.js atualizado com seis correções de segurança",
    texto:
      "O Next.js foi de 16.3.6 para 16.3.8, que fecha seis falhas publicadas no fim de setembro (vazamento de conteúdo pelo cache, envenenamento de cache em páginas estáticas, SSRF na otimização de imagem, entre outras). A conferência de dependências voltou a ficar limpa. De carona, apagar um cliente ou um estabelecimento volta para a lista sem recarregar a página inteira.",
  },
  {
    id: "premio-sem-quem-reclama-agora",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "O Prêmio não indica para pedir voto quem está com reclamação aberta",
    texto:
      "A lista do Prêmio indicava \"Maicon Santos · avaliou 10\" (de 2025) enquanto havia uma reclamação dele em aberto, esperando a nossa réplica. Pedir voto a quem está insatisfeito agora costuma piorar a conversa. Quem tem reclamação ou atendimento em aberto — casado pelo telefone, pelo e-mail ou pelo nome completo — sai dos indicados até ser resolvido.",
    href: "/reclame-aqui/premio",
  },
  {
    id: "dashboard-agenda-nao-diz-dia-livre",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "O Dashboard não diz mais \"nada pendente\" com a fila cheia",
    texto:
      "O cartão Agenda do dia dizia \"Nada pendente para hoje\" sempre que não havia atividade marcada — mesmo com 176 itens na fila do Meu dia. Agora diz \"Nenhuma atividade marcada na agenda para hoje\" e leva ao Meu dia, onde estão os casos e o NPS.",
    href: "/dashboard",
  },
  {
    id: "analytics-backlog-so-abertas",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "O backlog crítico do Analytics conta só o que ainda pede ação",
    texto:
      "O bloco \"Backlog crítico\" contava como \"sem resposta\" e \"com mais de 7 dias\" também reclamação já fechada, e dizia 11 onde o Dashboard dizia 10. Agora, no período escolhido, conta só as abertas — e a descrição do bloco diz isso.",
    href: "/reclame-aqui/analytics",
  },
  {
    id: "agenda-prazos-iguais-ao-menu",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "A Agenda conta os prazos estourados igual ao Meu dia",
    texto:
      "O \"ficou para trás\" da Agenda dizia 162 prazos estourados enquanto o Meu dia, no menu, dizia 121: a Agenda contava também o NPS que a regra dos 30 dias encerra de madrugada, que não tem mais prazo a cumprir. Agora usa a mesma conta, e o que está com as áreas aparece separado — \"121 prazos de caso ou NPS estourados e 1 com as áreas\".",
    href: "/agenda",
  },
  {
    id: "dashboard-cartoes-do-ra",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Os cartões do Dashboard contam o que a lista do clique mostra",
    texto:
      "\"Na fila da operação\" dizia 20 e, clicado, abria o quadro do Reclame Aqui com 17: o cartão somava os atendimentos das Redes. Agora \"Na fila\" e \"Risco de cancelamento\" contam só o Reclame Aqui, como a lista que abrem. No Impacto no negócio, a comparação com o mês passado sai em reais quando a porcentagem não faz sentido — de −R$ 300 para R$ 0 dizia \"+100%\", agora diz \"+R$ 300\".",
    href: "/dashboard",
  },
  {
    id: "quadro-sem-resposta-so-abertas",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "O quadro conta \"sem resposta\" igual ao menu, ao placar e à extensão",
    texto:
      "O cartão Reclamações e o filtro \"sem resposta pública\" do quadro contavam também reclamação já fechada: diziam 12 enquanto o menu, o placar e a extensão diziam 11. Agora todos seguem a mesma regra — aberta, do Reclame Aqui e sem resposta pública.",
    href: "/reclame-aqui",
  },
  {
    id: "aviso-incompletas-so-ra",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "O aviso de dados incompletos fala só das reclamações",
    texto:
      "O sino e a extensão diziam \"5 reclamações com dados do consumidor incompletos\" e o quadro mostrava 4: o quinto era um atendimento das Redes Sociais, que não se completa pelo quadro do Reclame Aqui. Agora o aviso conta só o Reclame Aqui, igual ao quadro.",
    href: "/reclame-aqui",
  },
  {
    id: "rotina-tempo-de-hoje",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "O tempo de cada atividade da rotina é o da parte de hoje",
    texto:
      "\"Verificar novos casos\" mostrava ~31h26 — o tempo do acumulado inteiro, inclusive o que o plano de recuperação já deixou para os próximos dias. Agora o tempo é só o de hoje (~19h37 com a fila atual) e, quando passa do expediente, aparece em âmbar com \"além do expediente\": o plano do dia encaixa o que cabe, na ordem do documento. E o placar diz \"1 dia seguido\", não \"1 dias seguidos\".",
    href: "/meu-dia",
  },
  {
    id: "distribuicao-dia-de-brasilia",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Distribuição do time conta a espera pelo dia de Brasília",
    texto:
      "Na Distribuição do time, o \"desde quando\" de cada item usava o dia em UTC: o que chegava depois das 21h aparecia como do dia seguinte, e a fila parecia mais nova do que é. Agora é o dia em Brasília, como no resto da plataforma.",
    href: "/distribuicao",
  },
  {
    id: "placar-encerrados-com-trabalho",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "nps",
    titulo: "O placar só conta como encerrado o ciclo do NPS que teve contato",
    texto:
      "Neste ciclo o placar dizia \"137 ciclos de NPS encerrados\" — e 119 eram respostas antigas que a rotina da madrugada fechou como Sem Retorno sem ninguém ter tentado falar com o cliente. Agora o placar, as conquistas e o resumo para a gestão só contam o encerramento com pelo menos um contato ou uma tentativa: 18 neste ciclo, contra 3 no mesmo ponto do anterior.",
    href: "/meu-dia",
  },
  {
    id: "meu-dia-cadencia-esgotada",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Reclamação com as tentativas esgotadas volta para o Meu dia",
    texto:
      "Quando o cliente não atende, o caso fica nas ligações até a cadência acabar (5 tentativas ou 7 dias). Depois disso ele saía das ligações e não voltava para lugar nenhum — uma reclamação ficou duas semanas fora de toda fila, 37 dias sem resposta pública. Agora, esgotada a cadência, ela volta para \"em aberto\" com o aviso \"tentativas esgotadas: publique a mensagem transparente\" e para os FUPs, como o guia manda.",
    href: "/meu-dia",
  },
  {
    id: "meu-dia-sem-duplicados",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "A fila do dia não repete mais o caso com tentativa aguardando retorno",
    texto:
      "Os itens que o servidor manda para o Meu dia (tentativa aguardando retorno, ligações da cadência) usavam um código do caso diferente do da tela, então a tela não reconhecia o caso: quem tinha uma tentativa pendente aparecia nos FUPs e de novo em \"em aberto\". Hoje eram 8 casos assim. E caso já fechado (aguardando avaliação, não resolvido) deixa de pedir FUP por uma tentativa antiga.",
    href: "/meu-dia",
  },
  {
    id: "sequencia-dois-tercos",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "A sequência de dias conta com dois terços da rotina, não só com ela inteira",
    texto:
      "A chama do placar só somava o dia com as 12 atividades marcadas — e, olhando a base, de 13 dias com marcas só um fechou tudo, então ela ficava quase sempre em zero. Agora o dia entra na sequência com dois terços da rotina (8 de 12). Ao salvar, o aviso diz a sequência ou quantas faltam para hoje contar. Dia útil sem atividade nenhuma prevista não interrompe mais.",
    href: "/meu-dia",
  },
  {
    id: "um-por-vez-fim-do-bloco",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "O bloco de foco avisa quando acaba, e a fila zerada conta o que você fechou",
    texto:
      "No Um por vez, o bloco de 25 ou 45 minutos chegava a 00:00 e ficava parado no cabeçalho, sem aviso. Agora aparece \"Bloco de 25 min encerrado: 6 itens fechados\" com a sugestão de pausa — e, se o navegador já permite notificações, ela chega mesmo com a aba atrás. Quando a fila zera depois de trabalho feito, a tela diz \"Fila zerada: N itens fechados agora\" em vez de \"Nada na fila\".",
    href: "/meu-dia?um-por-vez",
  },
  {
    id: "meu-dia-pular-da-a-volta",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "\"Pular\" no próximo passo não trava mais depois de dar a volta na fila",
    texto:
      "Depois de pular todos os itens da fila, o próximo passo voltava para o primeiro e o botão Pular parava de andar. Agora a volta recomeça a contagem e o Pular segue para o seguinte, no Meu dia e no próximo passo flutuante.",
    href: "/meu-dia",
  },
  {
    id: "placar-compara-com-o-ciclo",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "O placar diz \"ciclo anterior\", que é com o que ele compara",
    texto:
      "Desde que o placar passou a contar por ciclo, cada número ainda dizia \"+3 que a semana passada\". A conta sempre foi contra o ciclo anterior até o mesmo ponto; o texto e o tour agora dizem isso.",
    href: "/meu-dia",
  },
  /* ---------------- redes: captura ---------------- */
  {
    id: "redes-mencao-nao-e-link",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "redes",
    titulo: "A menção do Slack deixa de virar o link do atendimento",
    texto:
      "Quando a mensagem do Slack mencionava alguém do time (\"Olá @Carlos Isaac…\"), a captura guardava o link do perfil do Slack dessa pessoa como o endereço do atendimento, e o quadro das Redes mostrava \"@Carlos\" no lugar do cliente. A captura agora ignora esse link; os três atendimentos antigos são corrigidos pelo script de dados.",
    onde: "Redes Sociais → Capturar do Slack",
  },
  {
    id: "redes-email-nao-e-perfil",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "redes",
    titulo: "O e-mail do cliente deixa de virar perfil do Instagram na captura do Slack",
    texto:
      "Quando a mensagem do Slack trazia o e-mail do cliente, a captura tomava o \"@gmail.com\" por perfil do Instagram e gravava \"gmail.com\" como perfil do atendimento. Agora a arroba só vale como perfil quando está solta no texto, e perfil de verdade (\"@maria.doces\") continua saindo.",
    onde: "Redes Sociais → Capturar do Slack",
  },
  /* ---------------- plataforma: cadastros ---------------- */
  {
    id: "carga-nao-cria-usuario",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "A carga do Reclame Aqui não cria mais conta para quem saiu da operação",
    texto:
      "Quem atendeu reclamações e não tem login (ex-operacional, por exemplo) virava um usuário sem senha na lista de responsáveis e de times a cada carga. Agora a carga só avisa quem ficou sem conta: a reclamação entra sem responsável e quem for cuidar dela atribui na ficha. Cadastrar responsável à mão, em Times, continua como antes.",
    onde: "Configurações → Times; carga da planilha do Reclame Aqui",
  },
  /* ---------------- extensão: o painel ---------------- */
  {
    id: "ext-nota-da-resposta-acha-a-reclamacao",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "extensao",
    titulo: "A nota da resposta no Reclame Aqui volta a saber de qual reclamação é",
    texto:
      "Enquanto se escreve a resposta pública no HugMe ou no Reclame Aqui, a extensão dá a nota de 0 a 100 e os avisos. Ela identificava a reclamação pelo número do \"ID:\", mas no CW o protocolo é o código (COD) — o caso quase nunca era achado. Na prática, a nota não conferia se o nome do cliente estava certo, o passo e o prazo da reclamação nunca apareciam, e reescrever uma resposta já publicada acusava \"100% igual\" à da própria reclamação. Agora vão o COD e o número, e o servidor procura pelos dois — conferido contra as 40 reclamações mais recentes, todas achadas. De quebra: uma conferência que chega atrasada não pinta mais a nota de um texto antigo por cima da atual; o \"Pode publicar\" não some quando aparece a linha do caso; e voltar à mesma caixa não liga a conferência duas vezes.",
    onde: "Extensão → HugMe / Reclame Aqui → caixa da resposta pública",
  },
  {
    id: "ext-slack-e-atalho-no-tema",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Slack sem travar na prévia vazia, e respostas rápidas no tema do painel",
    texto:
      "No Slack, se o servidor não entendesse a mensagem como atendimento, o painel da prévia quebrava sem dizer nada; agora avisa e oferece tentar de novo. O contador \"Conferindo… 400 de 350\" também não passa mais do total no último lote. E o atalho de respostas rápidas ao lado da caixa do WhatsApp seguia sempre o tema do sistema: com o painel no escuro e o computador no claro, a janela saía clara. Passou a seguir o tema escolhido no painel.",
    onde: "Extensão → Slack; WhatsApp → Respostas rápidas",
  },
  {
    id: "ext-confirma-o-que-gravou",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Extensão confirma o que gravou: tentativa do NPS, anotação no caso, vínculo do contato",
    texto:
      "Quatro gravações terminavam caladas — o painel só se redesenhava, e quem clicou ficava sem saber se foi. Agora, depois da resposta do servidor, aparece a pílula no canto: \"Tentativa registrada no NPS.\", \"Contato registrado no NPS.\", \"Anotação gravada no caso.\" e \"Contato vinculado: esta conversa passa a ser reconhecida.\". E o \"desfazer vínculo\" ignorava o resultado: uma falha voltava ao painel como se tivesse desfeito; agora diz que não deu, e o vínculo continua à vista.",
    onde: "Extensão → Cliente e caso aberto",
  },
  {
    id: "ext-novo-caso-da-conversa",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "extensao",
    titulo: "\"Novo caso\" aberto da conversa: UF pelo DDD, data com calendário e rótulos que seguem a Origem",
    texto:
      "Três coisas no formulário que nasce do \"Cadastrar aqui\" do WhatsApp. A UF pelo DDD só funcionava no Reclame Aqui — a tabela morava no leitor do portal, que o WhatsApp não carrega —, então o caso saía sem estado mesmo com o telefone na tela; agora vem preenchida, com o aviso de onde veio. A data era um campo de texto \"Publicada em (AAAA-MM-DD)\" que quebrava a linha e desalinhava a Prioridade; virou um seletor de data, chamado \"Data do contato\" quando o caso vem de conversa (vazio, conta hoje). E trocar a Origem no seletor não mexia nos rótulos: com Reclame Aqui escolhido, o Id continuava dizendo \"deixe vazio para gerar\", e o portal exige o número. De quebra, calendário, listas e barras de rolagem nativas do painel passaram a seguir o tema escuro ou claro escolhido, e não o da página.",
    onde: "Extensão → WhatsApp → Cliente → Cadastrar aqui",
  },
  {
    id: "ext-leia-me-o-que-sai",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O manual da extensão diz, sem arredondar, o que sai do navegador",
    texto:
      "O LEIA-ME prometia que \"só três coisas\" saíam da máquina e que a consulta \"nunca\" levava uma conversa. Deixou de ser verdade quando a conversa passou a ser guardada, resumida e lida para os sinais. A seção foi reescrita em três grupos — o que sai sozinho ao abrir uma conversa, o que sai a cada 30 minutos (o vigia) e o que só sai com um clique (prévia do portal, guardar, IA, áudio, NPS, Google, Slack, planilha) —, dizendo o que é gravado e o que é só lido. A página de Opções da extensão ganhou a mesma frase sobre a leitura sem gravar. Tudo continua indo só para o endereço do CW configurado nas opções.",
    onde: "Extensão → LEIA-ME → O que a extensão lê",
  },
  {
    id: "ext-google-data-da-avaliacao",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Avaliação do Google registrada com a data certa, mesmo quando o texto fala de anos",
    texto:
      "O \"Registrar no CW\" do Google Perfil da Empresa deduz a data do \"há 2 semanas\" do cartão — mas procurava por unidade, a maior primeiro, no cartão inteiro. Uma avaliação que dizia \"sou cliente há 5 anos\" ia para a ficha com a data de cinco anos atrás, fora de qualquer janela e dos indicadores do mês. Agora vale a primeira expressão de tempo do cartão, que é a data logo abaixo do nome; \"esperei 3 dias\" no relato também não passa na frente. E a confirmação em dois tempos ganhou um \"cancelar\": se a leitura saiu errada, desfaz ali mesmo — antes o botão ficava parado em \"Confirmar\".",
    onde: "Extensão → Google Perfil da Empresa → Registrar no CW",
  },
  {
    id: "ext-agenda-hoje-amanha",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Agenda da extensão diz \"hoje\" e \"amanhã\"",
    texto:
      "Cada atividade levava a data cheia no canto (\"07/10/2026\"), e era preciso conferir o calendário para saber se era para agora. A etiqueta passou a dizer \"hoje\" ou \"amanhã\" quando é o caso; atrasada continua vermelha, com a data em que venceu.",
    onde: "Extensão → Agenda",
  },
  {
    id: "ext-navegacao-explica-a-ponta",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "\"‹ 3 de 12 ›\" diz quando chegou na ponta",
    texto:
      "No primeiro ou no último caso da lista, a seta apagada não dizia nada — nem ao passar o mouse, nem ao leitor de tela. Agora diz \"Este é o primeiro da lista\" ou \"Este é o último da lista\".",
    onde: "Extensão → caso aberto a partir de uma lista",
  },
  {
    id: "ext-tentativas-pelo-tipo",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Quantas tentativas o NPS pede, pelo tipo do ciclo",
    texto:
      "O formulário de tentativa da extensão dizia \"Três tentativas em 7 dias autorizam encerrar por falta de retorno\" para todo ciclo. Para o tipo \"Falta de Retorno\" o guia pede cinco — e a ficha da plataforma já contava cinco. Agora a extensão recebe o mínimo do próprio ciclo.",
    onde: "Extensão → NPS → Tentei contato",
  },
  {
    id: "ext-endereco-de-exemplo",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O exemplo de endereço nas Opções é o de produção",
    texto:
      "A tela de Opções sugeria \"https://cw-reputacao.vercel.app\" — um endereço que não é o da plataforma. Quem copiasse o exemplo ficava sem conexão. Agora o exemplo (e a mensagem de endereço inválido) é o de produção, https://cw-rho-eight.vercel.app.",
    onde: "Extensão → Opções",
  },
  {
    id: "ext-telefone-legivel",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Telefone legível no cartão do cliente; textos prontos sem o canal repetido",
    texto:
      "O cartão do cliente, na aba Histórico, mostrava o número cru — \"11960599984\". Agora \"(11) 96059-9984\". E na aba Responder cada texto pronto repetia o canal num selo logo abaixo do título (\"WhatsApp — primeiro contato\" e, embaixo, \"WhatsApp\"); o selo só aparece quando o título não diz o canal.",
    onde: "Extensão → conversa → Histórico e Responder",
  },
  {
    id: "ext-leia-me-limites",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "bastidores",
    titulo: "O manual da extensão diz o que vale hoje",
    texto:
      "Os \"limites conhecidos\" do LEIA-ME diziam que o vínculo com o estabelecimento não era gravado e que havia três contas de exemplo; hoje 293 das 371 reclamações têm a conta, pelo CPF ou CNPJ. E diziam que a rotina diária dependia de ligar um agendamento — ela já roda às 6h. O texto conta o estado de agora, inclusive o que falta: o resumo do dia ainda não sai por e-mail.",
  },
  {
    id: "rascunho-sem-em-breve",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O rascunho \"Responder agora\" sem o \"em breve\"",
    texto:
      "O primeiro rascunho das conversas dizia \"te retorno com uma posição em breve\" — e a análise de respostas da própria plataforma marca \"em breve\" como vago, um erro. O rascunho nascia com o defeito que ela aponta. Agora diz \"te dou uma posição ainda hoje\"; como todo rascunho, é para revisar antes de enviar.",
    onde: "Extensão → conversa → textos prontos",
  },
  {
    id: "slack-mencao-nao-e-cliente",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Slack das Redes: a menção a quem atende não vira o cliente",
    texto:
      "A automação do canal escreve \"Olá @Carlos Isaac Cliente Janaina entrou em contato no Instagram…\". O leitor tomava a menção pelo perfil do cliente: os atendimentos nasciam com o cliente \"@Carlos\" e o título \"Olá @Carlos Isaac Cliente…\". Agora a extensão manda as menções da mensagem, o servidor as tira junto com o \"Olá\", reconhece \"Cliente Janaina entrou\" (sem dois-pontos) como nome e não aceita \"Outras\", que é o que a automação escreve quando não sabe. O título passa a ser \"Cliente Janaina entrou em contato no Instagram…\".",
    onde: "Extensão → Slack · Redes Sociais",
  },
  {
    id: "ext-nome-do-contato-no-whatsapp",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O nome do contato no WhatsApp é o nome, e não o subtítulo",
    texto:
      "A extensão lia o nome no primeiro texto com dica do cabeçalho — e no WhatsApp de agora quem tem dica é o subtítulo. Das 30 conversas guardadas, 20 tinham o contato \"clique para mostrar os dados do contato\", 3 \"Conta comercial\", 2 \"online\" e 1 \"ic-person-filled\" (o ícone do avatar). Como o nome também é a chave do painel, ele recarregava a cada \"online\" → \"digitando…\". Agora a leitura pega o primeiro texto do cabeçalho que é nome de verdade, e a conferência do leitor prova seis cabeçalhos diferentes.",
    onde: "Extensão → WhatsApp Web",
  },
  {
    id: "ext-etapa-sem-nome-cortado",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Mudar de etapa sem o nome cortado",
    texto:
      "Voltar, avançar e \"outra etapa\" dividiam a mesma linha, e os dois botões cortavam o nome (\"← Aguardand…\", \"Aguardando a…\"). Voltar é raro: virou só a seta, com o nome na dica. O avançar ganhou o espaço e mostra a etapa inteira.",
    onde: "Extensão → cartão do caso",
  },
  {
    id: "ext-agenda-sem-protocolo-repetido",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Agenda da extensão sem o protocolo repetido",
    texto:
      "A atividade \"Cobrar retorno de Desenvolvimento — RA-JJ45…\" mostrava o protocolo de novo na linha de baixo, antes do assunto do caso. Quando o título já tem o protocolo, a linha traz só o assunto.",
    onde: "Extensão → aba Agenda",
  },
  {
    id: "ext-nao-informado-fora-dos-titulos",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "\"Não informado\" saiu também dos títulos das abas",
    texto:
      "As abas Reclame Aqui e NPS diziam \"RECLAME AQUI · NÃO INFORMADO\" quando a reclamação chegou sem o consumidor. Agora o título fica só com a frente, e o cabeçalho do cliente mostra o telefone da conversa no lugar de \"Sem nome\", com a nota \"a reclamação está sem o nome do consumidor\".",
    onde: "Extensão → abas Cliente, RA e NPS",
  },
  {
    id: "sem-resposta-uma-conta",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "\"Sem resposta\" com uma conta só",
    texto:
      "O popup e o Painel da extensão diziam \"5 sem resposta\" — contavam só a coluna Novo —, enquanto o menu da plataforma e o Meu dia diziam 12: a reclamação já \"Em tratativa\", ainda sem resposta no portal, sumia do número da extensão. Agora todos contam a reclamação aberta sem resposta pública: o popup, o Painel, a lista que o número abre, o aviso do sino e as sugestões da conversa. O aviso do sino leva direto à lista filtrada.",
    onde: "Extensão → popup e Painel · sino de avisos",
  },
  {
    id: "ext-selo-de-espera-pelo-nome-certo",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Selo de espera e etiquetas pelo nome certo",
    texto:
      "O selo \"espera 20 min\" da lista do WhatsApp guardava a sua resposta pelo nome da conversa aberta — e lia o subtítulo, igual para toda conversa. A marca de \"já respondida\" nunca casava com a linha. Agora usa o mesmo leitor do nome corrigido, e a linha da lista sem dica de nome também ganha selo e etiqueta.",
    onde: "Extensão → lista de conversas do WhatsApp Web",
  },
  {
    id: "ext-aviso-do-whatsapp-nao-e-fala",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O aviso de criptografia não é mais mensagem do cliente",
    texto:
      "Numa tela só com foto e áudio, o \"As mensagens e ligações são protegidas com a criptografia de ponta a ponta\" e o \"Aguardando mensagem…\" eram guardados como fala do cliente. Agora a extensão os descarta, e o servidor marca como aviso o que chegar assim.",
    onde: "Extensão → Guardar a conversa",
  },
  {
    id: "ext-aba-cliente",
    dia: "2026-10-05",
    tipo: "novo",
    frente: "extensao",
    titulo: "Aba Cliente para voltar à conversa",
    texto:
      "A conversa aberta ganhou aba própria na barra do painel. Antes, voltar a ela dependia de clicar de novo na aba em que você estava — um gesto que ninguém adivinha. Clicar na aba em que você já está agora recarrega aquela tela.",
    onde: "Extensão → barra de abas",
  },
  {
    id: "ext-caso-a-caso",
    dia: "2026-10-05",
    tipo: "novo",
    frente: "extensao",
    titulo: "Caso a caso, sem voltar à lista",
    texto:
      "O caso aberto a partir de uma lista mostra \"‹ 3 de 12 ›\" ao lado do voltar, e as setas ← e → do teclado passam para o anterior ou o próximo. Trabalhar a fila era abrir, registrar, voltar, rolar e abrir o próximo.",
    onde: "Extensão → caso aberto",
  },
  {
    id: "ext-numeros-nas-abas",
    dia: "2026-10-05",
    tipo: "novo",
    frente: "extensao",
    titulo: "Números nas abas",
    texto:
      "RA mostra quantas reclamações esperam resposta ou réplica, NPS quantos ciclos estão fora do prazo e Agenda o que vence hoje ou já venceu — sem abrir a aba. São as mesmas contas do Painel e do popup, atualizadas ao abrir a gaveta.",
    onde: "Extensão → barra de abas",
  },
  {
    id: "ext-painel-move-a-nota",
    dia: "2026-10-06",
    tipo: "novo",
    frente: "extensao",
    titulo: "\"O que move a nota\" no Painel da extensão",
    texto:
      "Logo abaixo da nota do Reclame Aqui, as ações que mais sobem a nota agora, com o número ao lado: \"Responder às 12 sem resposta pública · 8,8 → 9,0\", \"Pedir avaliação às 7 da vez · 8,8 → 8,9\". Um clique abre a tela certa na plataforma. É a mesma conta do Meu dia e do popup.",
    onde: "Extensão → Painel",
  },
  {
    id: "ext-abas-com-icone",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Abas com ícone e teclas de 1 a 6",
    texto:
      "Cliente, RA, NPS, Redes, Painel e Agenda com ícone e nome curto — o \"Reclame Aqui\" não sai mais cortado. Com o foco no painel, as teclas 1 a 6 trocam de aba.",
    onde: "Extensão → barra de abas",
  },
  {
    id: "ext-menu-do-cabecalho",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Menu ⋯ no cabeçalho",
    texto:
      "Manter aberto, tema, voltar para a lateral, abrir sozinho na conversa, botão no canto, atalhos e opções num lugar só. O rodapé que ocupava uma linha inteira da gaveta saiu, e a gaveta ganhou altura para o que importa.",
    onde: "Extensão → ⋯ no cabeçalho",
  },
  {
    id: "ext-cabecalho-e-icones",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Cabeçalho sólido e ícones de traço",
    texto:
      "Sem gradiente e sem emoji como ícone (📌, ◑): os botões viraram ícones de traço que seguem o tema claro e o escuro, no painel e no popup. O botão redondo também perdeu o gradiente.",
    onde: "Extensão",
  },
  {
    id: "ext-agora-sem-formulario",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "\"Agora\" sem formulário aberto",
    texto:
      "Perguntar, Anotar e Lembrete viraram três botões; o formulário abre no clique, um de cada vez, e fica aberto se a tela se redesenhar. Antes eram dez campos e três botões roxos empilhados em todo atendimento.",
    onde: "Extensão → Cliente → Agora",
  },
  {
    id: "ext-perguntar-direto",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Perguntar ao assistente mais direto",
    texto:
      "As perguntas prontas viraram botões e o campo ficou numa linha com o Perguntar ao lado. Uma conversa já em andamento com o assistente abre o painel dele sozinha.",
    onde: "Extensão → Cliente → Agora → Perguntar",
  },
  {
    id: "ext-outro-canal-em-uma-linha",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "\"Já está em outro canal\" em uma linha",
    texto:
      "O aviso de que o cliente está no Reclame Aqui mas não no WhatsApp virou uma linha com \"Cadastrar aqui\" ao lado — era um aviso âmbar mais um botão roxo da largura da gaveta.",
    onde: "Extensão → Cliente → Agora",
  },
  {
    id: "ext-caso-passos-em-grade",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Passos do documento em grade",
    texto:
      "No caso aberto, os passos ficam em dois grupos lado a lado: Registrar (1º contato, tentei contato, mandei atualização, cliente confirmou, pedi a avaliação) e Copiar texto (atualização, pedido de avaliação, #incidentes). Eram oito botões da largura da gaveta, e o relato ficava três rolagens abaixo. O que já foi feito aparece numa linha verde.",
    onde: "Extensão → caso aberto",
  },
  {
    id: "ext-caso-voltar-diz-onde",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "O voltar diz para onde volta",
    texto:
      "No alto do caso: \"← Reclame Aqui\", \"← Agenda\", \"← Cliente\" — de onde ele foi aberto. O voltar sem rótulo do cabeçalho saiu.",
    onde: "Extensão → caso aberto",
  },
  {
    id: "ext-etapa-em-uma-linha",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Mudar de etapa em uma linha",
    texto:
      "Voltar, avançar e \"outra etapa…\" numa linha só. A caixa tracejada \"início do fluxo\", do tamanho de um botão, sumiu — o vizinho ocupa o lugar, e o avançar fica destacado.",
    onde: "Extensão → caso aberto e listas",
  },
  {
    id: "ext-dossie-e-resumo",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Dossiê e resumo lado a lado",
    texto:
      "\"Abrir o dossiê\" (na plataforma) e \"Resumo rápido\" (ali mesmo) viraram dois botões pequenos. A análise da IA (\"Ler com calma\" e \"Ler rápido\") perdeu os \"(~10 s)\" do rótulo — o tempo foi para a dica ao passar o mouse.",
    onde: "Extensão → caso aberto",
  },
  {
    id: "ext-relato-recolhido",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Relato longo recolhido",
    texto:
      "O relato do consumidor com mais de 700 caracteres abre em oito linhas, com \"ler o relato inteiro\" logo abaixo. O texto inteiro empurrava as anotações para fora da vista.",
    onde: "Extensão → caso aberto",
  },
  {
    id: "ext-marcar-atividade-recolhido",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Marcar uma atividade atrás de um botão",
    texto:
      "No Painel e na Agenda, o formulário de atividade abre no clique. Aberto em toda visita, ocupava meia tela. O cartão da agenda também perdeu o \"sem caso ligado\" tracejado.",
    onde: "Extensão → Painel e Agenda",
  },
  {
    id: "ext-outras-frentes-uma-linha",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Outras frentes do contato em uma linha",
    texto:
      "Cada frente onde o contato também está (Reclame Aqui, NPS, Redes) virou uma linha clicável com o total e o que está em aberto. Era um cartão de quatro linhas para cada uma.",
    onde: "Extensão → abas RA, NPS e Redes",
  },
  {
    id: "ext-outras-frentes-propria-aba",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "extensao",
    titulo: "A própria aba não aparece como \"outra frente\"",
    texto:
      "Na aba Reclame Aqui, o bloco \"este contato em outras frentes\" chegava a mostrar o próprio Reclame Aqui, com \"esta aba não os mostra\".",
    onde: "Extensão → abas RA, NPS e Redes",
  },
  {
    id: "ext-nps-sem-reclamacao-falsa",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "extensao",
    titulo: "NPS sem o \"não tem reclamação\" falso",
    texto:
      "Na aba NPS, um bloco dizia \"este contato não tem reclamação cadastrada\" logo abaixo do cartão da reclamação aberta dele. O bloco do dossiê agora só aparece quando há reclamação.",
    onde: "Extensão → NPS",
  },
  {
    id: "ext-nota-com-virgula",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Nota com vírgula no painel",
    texto: "O Painel mostrava a nota do Reclame Aqui como \"8.8\". Agora \"8,8\", como no resto da plataforma.",
    onde: "Extensão → Painel",
  },

  {
    id: "ext-textos-do-canal-certo",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Textos prontos do canal certo",
    texto:
      "A aba Responder escolhia os textos só pela categoria: numa reclamação do Reclame Aqui aberta no WhatsApp, o único sugerido era \"NPS — promotor, pedido de indicação\". Agora o texto da pesquisa só aparece com ciclo de NPS aberto, o do direct só para caso das Redes, e a ordem segue a página onde o painel está.",
    onde: "Extensão → Cliente → Responder",
  },
  {
    id: "ext-textos-preenchidos",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Textos prontos já preenchidos",
    texto:
      "O texto copiado na aba Responder já sai com o primeiro nome do cliente, o protocolo, quem está atendendo e o estabelecimento. O que só você pode escrever ([SEU NOME], [NOTA]…) aparece avisado embaixo, antes de mandar. Cada texto mostra também o canal para que foi escrito.",
    onde: "Extensão → Cliente → Responder",
  },

  {
    id: "ext-cabecalho-sem-nao-informado",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "extensao",
    titulo: "\"Não informado\" não aparece mais como nome",
    texto:
      "A reclamação que o vigia traz do portal chega sem o nome do consumidor, e o cabeçalho do painel estampava \"Não informado\" em negrito com a conversa da pessoa aberta ao lado. Agora vai o nome do contato, com a observação de que a reclamação está sem o nome.",
    onde: "Extensão → Cliente",
  },

  {
    id: "ext-aba-caso-em-grade",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Editar o caso pela extensão, em duas colunas",
    texto:
      "Na aba Caso, responsável e prioridade, categoria e subcategoria, telefone e e-mail ficam lado a lado, e o que falta no cadastro é marcado no próprio campo (\"falta\", com a borda laranja) — eram nove campos empilhados e uma lista \"Falta:\" no alto. Ao salvar, um aviso confirma o protocolo e quantos campos foram gravados, depois da resposta do servidor.",
    onde: "Extensão → Cliente → Caso",
  },

  {
    id: "ext-nps-no-cliente",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "O ciclo do NPS direto na conversa",
    texto:
      "Quem chega pelo NPS, sem reclamação, via só \"o ciclo do NPS está na aba NPS\" e um botão para ir buscá-lo — justamente na conversa sobre o NPS. Agora o ciclo aberto aparece ali: nota, prazo, etapa, tentativa e pós-contato, além do Perguntar. Com mais de um ciclo, um botão leva aos outros.",
    onde: "Extensão → Cliente (contato do NPS)",
  },
  {
    id: "ext-nps-compacto",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Tentativa e pós-contato do NPS atrás de dois botões",
    texto:
      "\"Tentei contato\" e \"Depois do contato\" abrem cada um o seu formulário, um por vez — eram dois cartões abertos com um parágrafo de regra cada. A regra ficou numa linha dentro do que abre (\"três tentativas em 7 dias autorizam encerrar… esta é a 2ª\"). A etapa perdeu a caixa \"início do ciclo\" e o avançar ficou destacado.",
    onde: "Extensão → NPS",
  },

  {
    id: "ext-contato-novo",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "\"Contato novo\" em vez de \"Nada encontrado\"",
    texto:
      "Uma conversa de quem ainda não está na base abria com \"Nada encontrado\", como se a busca tivesse falhado. Agora diz \"Contato novo\", com o Cadastrar caso e o \"quem é este contato\" logo abaixo. \"Nada encontrado\" ficou para a busca digitada que não acha nada.",
    onde: "Extensão → Cliente",
  },

  /* ---------------- extensão: popup e opções ---------------- */
  {
    id: "popup-abria-rolado",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "extensao",
    titulo: "O popup abria rolado para o fim",
    texto:
      "Ao clicar no ícone, o popup já abria 800 px para baixo, com a nota fora da vista: o campo de busca, no fim da página, recebia o foco. A busca foi para o topo — é a primeira coisa que se usa — e o foco não rola nada.",
    onde: "Extensão → ícone (popup)",
  },
  {
    id: "popup-curva-meses-fechados",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Curva da nota só com meses fechados",
    texto:
      "A \"Nota mês a mês\" do popup terminava no mês corrente: no dia 5 de outubro estampava \"2,6 em out/26 · 1 reclamação ▼ 5,5\" — um mês de cinco dias. Agora são os 12 meses fechados, com a mesma conta da tela de Análise: \"8,1 em set/26 · 19 reclamações\".",
    onde: "Extensão → ícone (popup)",
  },
  {
    id: "popup-formato-brasileiro",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "extensao",
    titulo: "Popup no formato daqui",
    texto:
      "Nota com vírgula (8,8 e não 8.8), janela em dd/mm/aaaa (era 2026-04-01) e o selo RA1000 que aparecia duas vezes lado a lado. O 🎉 das conquistas virou um marcador discreto.",
    onde: "Extensão → ícone (popup)",
  },
  {
    id: "opcoes-sem-promessa-falsa",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "extensao",
    titulo: "As Opções dizem o que a extensão faz de verdade",
    texto:
      "A página dizia \"mensagem, histórico e mídia não são lidos\" e \"nada é gravado sem você confirmar\" — deixou de ser verdade quando a conversa passou a se guardar sozinha, o vigia passou a pôr reclamações no quadro e o completar passou a gravar ao abrir. Reescrita com o que acontece hoje, inclusive o que continua nunca acontecendo: enviar mensagem ou publicar resposta.",
    onde: "Extensão → Opções",
  },
  {
    id: "opcoes-em-grupos",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Opções em quatro grupos",
    texto:
      "Os dez interruptores estavam numa seção só, \"Comportamento\", misturando WhatsApp, Reclame Aqui e avisos. Agora: O painel (abrir sozinho, empurrar a página), No WhatsApp Web (etiquetas, conversas sem resposta), Reclame Aqui (vigia, completar ao abrir) e Avisos (número no ícone, prazos, cobrança das etapas, aviso diário).",
    onde: "Extensão → Opções",
  },
  {
    id: "captura-redes-na-marca",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "extensao",
    titulo: "Captura das Redes e botão do Google na cor da marca",
    texto:
      "Na planilha do Google e no Slack, os botões da janela de captura eram pretos, e o \"Registrar no CW\" das avaliações do Google também — diferentes de todo o resto da extensão. Agora são roxos, no claro e no escuro.",
    onde: "Extensão → Planilha do Google, Slack e Google Perfil",
  },
  {
    id: "ext-so-abre-http",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "bastidores",
    titulo: "A extensão só abre endereços da web",
    texto:
      "O painel podia pedir para abrir em aba nova qualquer endereço, inclusive data: e javascript:. Agora só http e https — o popup já fazia assim; o painel passava direto.",
    onde: "Extensão",
  },

  /* ---------------- plataforma ---------------- */
  {
    id: "lembrete-com-nome-certo",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Lembrete da conversa sem \"clique para mostrar os dados do contato\"",
    texto:
      "Os lembretes que nascem das conversas guardadas (\"Retorno combinado com…\", \"Pedido de…\", \"Reunião com…\") levavam o nome gravado da conversa — que em 20 delas era o subtítulo do WhatsApp. Agora só entra nome de verdade; sem ele, o título fica \"Retorno combinado: …\".",
    href: "/agenda",
  },
  {
    id: "conversas-nome-e-ultima-fala",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Conversas com o nome certo e a última fala de verdade",
    texto:
      "A lista de Conversas mostrava \"clique para mostrar os dados do contato\" em 20 conversas e, em várias, o aviso de criptografia como última mensagem — o aviso não tem hora, e o banco põe o que não tem hora primeiro na ordem decrescente. Por isso \"Esperando a gente\" dizia 12 quando eram 6. Agora o nome falso dá lugar ao estabelecimento, ao cliente do NPS ou ao telefone formatado (+55 67 98289-1760); os avisos são lidos como avisos, e a conversa guardada de novo recebe o nome certo.",
    href: "/conversas",
  },
  {
    id: "conversas-na-ficha-e-no-dossie",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Conversas certas também na ficha do caso e no dossiê",
    texto:
      "A lista de Conversas já tinha o nome e a última fala corrigidos, mas o bloco \"Conversas do WhatsApp\" da ficha do caso lia por outro caminho: mostrava \"clique para mostrar os dados do contato\" e, como última mensagem da cliente, \"Aguardando mensagem. Essa ação pode levar alguns instantes\". O dossiê, que sustenta um pedido diante de terceiro, levava junto o aviso de criptografia como fala e assinava cada fala da cliente com o nome falso. Agora a ficha, o dossiê, o resumo por IA, o Radar, o cancelamento e a análise de respostas usam o nome de verdade (ou o telefone) e deixam os avisos do WhatsApp de fora.",
    href: "/conversas",
  },
  {
    id: "exportar-metricas-voltou",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Exportar a Planilha de Métricas voltou a funcionar",
    texto:
      "O botão respondia \"Intervalo de datas inválido\" para qualquer período: a conferência da data tinha perdido as barras numa edição e só aceitava o texto literal \"dddd-dd-dd\". No mesmo tipo de defeito, a exportação da conversa trocava cada \"s\" do resumo por espaço (\"Re umo salvo\"), e a prova de envio dos disparos da extensão não juntava os espaços.",
    href: "/analytics",
  },
  {
    id: "nps-tentativa-em-um-clique",
    dia: "2026-10-06",
    tipo: "novo",
    frente: "nps",
    titulo: "Tentativa de contato registrada em um clique",
    texto:
      "\"O que aconteceu\" é obrigatório porque é o que sustenta encerrar por falta de retorno — e virou pedágio: das 118 tentativas gravadas, 33 diziam só \".\" e 72 \"não tive retorno\" ou \"tentativa de contato feita\". Agora o campo traz atalhos do canal escolhido (\"Caixa postal\", \"Número errado\", \"Mensagem não entregue\", \"Visualizou e não respondeu\"…); um clique preenche, outro soma. O mesmo na extensão. Texto sem letra nem número deixou de passar, e os \".\" que já estavam gravados não aparecem mais como anotação.",
    href: "/nps",
    onde: "Ficha do NPS → Tentei contato · Extensão → NPS → Tentei contato",
  },
  {
    id: "nps-analise-numeros",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "nps",
    titulo: "Análise do NPS: média com uma casa e nada de \"0%\" para quem existe",
    texto:
      "Na tabela da tendência a média aparecia \"9\" logo abaixo de \"9,1\", como se fosse outra escala; agora é sempre \"9,0\". E nas barras de tipo e causa, 2 respostas em 4 mil apareciam como \"(0%)\" — como se fossem nenhuma. Agora dizem \"(< 0,1%)\". Vale para todas as barras da plataforma.",
    href: "/nps/analise",
  },
  {
    id: "nps-quatro-frentes-sem-o-proprio",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "nps",
    titulo: "\"Nas quatro frentes\" não conta o próprio ciclo",
    texto:
      "Na ficha do NPS, o bloco que mostra o cliente nas outras frentes listava o ciclo aberto na tela como \"NPS · 1 em aberto\" — parecia que havia outro esperando. Agora ele fica de fora, e a frente diz \"Nenhum além deste\" quando é o único.",
    href: "/nps",
  },
  {
    id: "nps-coluna-encerrado",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "nps",
    titulo: "A coluna \"Encerrado\" diz para que serve",
    texto:
      "No filtro \"Em aberto\" a coluna fica vazia e dizia só \"Ciclo fechado.\". Agora explica o gesto: solte um cartão ali para encerrar, e a ficha abre para escolher o desfecho.",
    href: "/nps",
  },
  {
    id: "mostrar-mais-faltam",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "\"Mostrar mais 40 · faltam 253\"",
    texto:
      "O botão das listas longas dizia \"Mostrar mais 40 de 253\" — lido como 40 de um total de 253, quando 253 era o que faltava. Agora diz \"faltam\", e no último lote \"Mostrar os 9 restantes\". Nos quadros e listas do Reclame Aqui e do NPS, nas categorias, no prêmio e nos itens da atividade.",
  },
  {
    id: "prazos-da-documentacao-em-todo-lugar",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Prazo de verdade em todo caso: os da documentação, enquanto nada for cadastrado",
    texto:
      "Nenhuma regra de prazo está cadastrada em Processos. O Meu dia já usava, nesse caso, os prazos da documentação (a tabela de criticidade do Reclame Aqui e o 1º contato das Redes) e dizia \"19 do Reclame Aqui fora do prazo\" — mas a ficha de cada um desses casos, o quadro, o painel da extensão, o \"Pede ação agora\" e Processos diziam \"Sem prazo\". A mesma reclamação estava atrasada e em dia ao mesmo tempo. Agora a regra vale dentro do próprio relógio: Processos passou de 0 para 13 fora do prazo (o mais antigo com a solução atrasada 37 dias úteis), e o \"Pede ação agora\" conta os casos junto do NPS. Cadastrar regras em Processos continua valendo por cima.",
    href: "/processos",
  },
  {
    id: "prazos-estourados-de-onde",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "\"201 prazos estourados\" diz de onde vêm",
    texto:
      "O aviso do Meu dia somava NPS e casos num número só, e logo abaixo o plano falava em 108 do NPS e 19 do Reclame Aqui — ninguém sabia o que somava com o quê. Agora diz \"188 do NPS e 13 casos\", e explica que os atrasados vão na frente do plano na cota de cada dia (antes prometia que todos estavam na frente).",
    href: "/meu-dia",
  },
  {
    id: "clientes-nao-informado",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "\"Não informado\" não é um cliente",
    texto:
      "A lista de Clientes juntava pelo nome, e as reclamações que chegaram sem o consumidor viravam um cliente \"Não informado\" com três reclamações abertas — três pessoas diferentes. Agora ficam fora da lista (continuam no Reclame Aqui, com o aviso de dados incompletos), e nem a ficha do caso nem a extensão oferecem \"Ver cliente\" para quem não tem nome.",
    href: "/clientes",
  },
  {
    id: "jornada-quadro-em-lotes",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Quadro da Jornada desenha 30 clientes por etapa, e não mil",
    texto:
      "O ciclo de vida desenhava todos os clientes de uma vez — só \"Primeiro contato\" passava de 800 cartões, quase 15 mil elementos na tela, e arrastar um cliente engasgava. Cada etapa agora mostra 30 e um \"Mostrar mais 30 · faltam 808\" embaixo; o número no topo da coluna continua sendo o total, e o cliente aberto ao lado fica à vista mesmo além do lote. A tela caiu para menos de 3 mil elementos, e a separação por etapa passou a ser feita numa passada só.",
    href: "/jornada",
  },
  {
    id: "fluxo-diz-o-que-conta-como-aberto",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "Configurar fluxo diz se cada etapa conta como aberta ou sai da fila",
    texto:
      "A fila do Reclame Aqui dizia \"22 em aberto\" e, entre os chips, \"Finalizado 4\". Não é erro de conta: só Aguardando avaliação, Resolvido e Não resolvido tiram o caso da fila, e toda etapa criada no fluxo conta como aberta — de propósito, para nenhuma etapa nova sumir dos indicadores. Mas isso não aparecia em lugar nenhum. Agora cada etapa mostra \"conta como aberta\" ou \"sai da fila\", e uma etapa cujo nome soa como fim (Finalizado, Encerrado, Concluído…) mas conta como aberta ganha um aviso: os casos nela seguem na fila, nos prazos e no \"sem resposta\".",
    href: "/reclame-aqui/configuracoes?tab=status",
  },
  {
    id: "menu-do-ra-em-grupos",
    dia: "2026-10-08",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "Reclame Aqui com 6 entradas em vez de 13",
    texto:
      "O menu do Reclame Aqui listava treze telas soltas — opção demais para achar o que se quer. Agora são seis entradas, uma por assunto: Quadro, Avaliações, Respostas, Nota e metas, Análise e Configurar. As telas do mesmo assunto viraram abas dentro da entrada: em Nota e metas ficam Índice, Plano de ação, Calculadora e Prêmio; em Análise, Analytics, Gráficos e Tempo ideal; no Quadro, a Triagem; em Configurar, o Fluxo e as Categorias. Nenhuma tela sumiu e os endereços são os mesmos. A barra do topo do módulo cabe numa linha só, e o menu lateral marca a entrada certa em qualquer aba dela.",
    href: "/reclame-aqui",
  },
  {
    id: "plural-quando-e-um",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Quando é um, a frase fica no singular",
    texto:
      "Uma varredura nos textos montados com número achou onze que saíam como \"Existem 1 reclamações sem resposta pública\", \"1 dos 5 casos em aberto estão fora do prazo\", \"Só 1 avaliações na aba de 6 meses\", \"todos os 1 detratores do ciclo\", \"1 mensagens numa conversa nova\", \"setembro: 1 reclamações\", \"1 dias não utilizados\" ou, na extensão, \"lendo 1 mensagens…\". Agora concordam: no Assistente (sem resposta, fora do prazo, risco de cancelamento e há quantos dias a mais antiga está parada — \"de hoje\" quando é do dia), no relatório do ciclo, nas metas do ciclo, na importação de conversa, na previsão de reclamações, na renegociação, no plano do mês e no resumo da conversa da extensão.",
  },
  {
    id: "saude-dos-dados",
    dia: "2026-10-07",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Saúde dos dados: o que na base está errado e mexe nos números, com o caminho para corrigir",
    texto:
      "Em Configurações → Cadastros, um painel novo confere a base a cada abertura e aponta o que distorce alguma conta: mensalidade fora de escala (a Kantinho Burger com R$ 20.999, sobra do bug do ×100), conta com plano que não existe na tabela (238 no \"Essencial\"), caso aberto com o responsável de teste, atendimento das Redes com a menção do Slack no lugar do cliente, resposta pública sem data, etapa com nome de fim que conta como aberta (\"Finalizado\", 4 casos), causa raiz sem nome de verdade e atividade com o texto do WhatsApp no título. Cada achado diz por que importa, o que fazer e leva direto ao registro. Nada é corrigido sozinho — quem administra decide, e o painel só aparece para administrador.",
    href: "/configuracoes",
  },
  {
    id: "prazos-estourados-batem-com-o-plano",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "nps",
    titulo: "\"Prazos estourados\" do NPS batem com o plano de recuperação: 108, e não 147",
    texto:
      "No Meu dia, o aviso dizia \"160 prazos estourados — 147 do NPS e 13 casos\" logo acima do plano de recuperação com \"110 NPS fora do prazo\"; o popup da extensão somava os mesmos 147. A diferença eram 38 ciclos com mais de 30 dias sem nenhuma resposta: a regra do guia já autoriza encerrá-los como Sem Retorno, e a rotina da madrugada faz isso (50 por noite, e tem fechado 50 — o acumulado está sendo escoado). Não há mais prazo de 1º contato a cumprir neles, e o plano já não os contava. Agora o aviso e o popup também não: 108 vencidos e 2 vencendo hoje. E a rotina passou a encerrar do mais antigo para o mais novo; antes pegava os elegíveis sem ordem.",
    href: "/meu-dia",
  },
  {
    id: "sem-resposta-uma-regra",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "\"Sem resposta\" com o mesmo número em todo lugar: 12, e não 13",
    texto:
      "O Meu dia mostrava \"Respostas públicas 0/13 — zerar a fila: 13 ainda sem resposta\" logo acima de \"Responder às 12 sem resposta pública\". A 13ª era uma reclamação já fechada, avaliada como não resolvida sem resposta nossa: não há mais o que responder nela. A meta do ciclo, a meta do dia, o relatório (\"sem resposta agora\"), o Dashboard e o Assistente contavam qualquer reclamação sem texto de resposta — fechada ou aberta, e o Assistente ainda somava atendimentos das Redes, que nunca têm resposta pública. Agora existe uma regra só, usada por todos que pedem ação: reclamação do Reclame Aqui, aberta e sem resposta pública. A conta da nota segue o portal e continua considerando a fechada. Uma conferência nova prova contra o banco que todos dizem o mesmo número.",
    href: "/meu-dia",
  },
  {
    id: "celular-e-leitor-de-tela-34-telas",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "34 telas conferidas no celular e no leitor de tela",
    texto:
      "Cada tela foi aberta com 375 px de largura (um celular comum) e vasculhada atrás de rolagem lateral e de qualquer elemento passando da borda: nenhuma das 34 vazou. Na mesma varredura, a procura por botão sem nome e campo sem rótulo achou 13 telas com campos que o leitor de tela anunciava só como \"caixa de texto\": as buscas do quadro do RA, do NPS, de Clientes, Estabelecimentos, Respostas prontas e Times; os filtros de etapa, categoria e tipo; o limite WIP do fluxo; o mês e os números manuais das Métricas diárias; os campos dos tipos de Impacto; os tópicos da Jornada; a pergunta ao Assistente; e o texto editável do Meu dia e do Relatório. Todos ganharam nome.",
  },
  {
    id: "novidades-com-data",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Novidades mostram o dia de cada mudança, a mais nova primeiro",
    texto:
      "Com mais de cem itens, não dava para saber o que tinha entrado hoje: cada mudança já guardava o dia, mas a tela não mostrava, e a ordem dentro de cada frente dependia de onde o item foi escrito. Agora o dia aparece ao lado do selo (Corrigido, Melhorou, Novo) e cada frente começa pelo mais recente.",
    href: "/novidades",
  },
  {
    id: "conferido-em-producao",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "bastidores",
    titulo: "Conferido no modo produção: build limpo, 66 tentativas de invasão barradas, telas em menos de 0,3 s",
    texto:
      "O build de produção (o mesmo que a Vercel roda) passou limpo: TypeScript sem erro e 61 páginas geradas. Com ele no ar localmente, o teste que tenta entrar indevidamente por cada porta — sem sessão, com sessão falsificada ou vencida, conta desativada, token de API errado, cadastro, conexão do Google — teve as 66 tentativas recusadas, já com a porta nova (proxy). Todas as telas abriram com conteúdo, de 85 a 280 ms; as leituras do Meu dia levam 425 ms e o NPS inteiro, 1,2 s. A lentidão que aparece no computador de desenvolvimento é a compilação do modo dev, não a aplicação. Também rodaram as 20 conferências que gravam no banco com dado descartável — casos, histórico, edição simultânea, mover, tratativa, cadastros, exclusão, importações, NPS, duas etapas, freio de login, vigia e o contrato da extensão — e todas passaram; as tabelas foram contadas antes e depois e ficaram idênticas. Uma delas acusava erro por usar um nome antigo de categoria (\"Cobrança\", que desde a unificação vira Financeiro) e foi atualizada. Só duas ficaram de fora de propósito: a que roda a rotina da madrugada inteira (mexeria em ciclos reais e no Wootric) e a que altera um estabelecimento real.",
  },
  {
    id: "middleware-vira-proxy",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "bastidores",
    titulo: "A porta de entrada segue a convenção nova do Next 16",
    texto:
      "O arquivo que confere a sessão antes de cada tela se chamava \"middleware\", nome que o Next 16 descontinuou — a cada subida do servidor vinha o aviso. Virou \"proxy\", com a mesma regra: sem sessão, as telas mandam para o login e a API responde 401; com sessão, a tela de login manda para o Meu dia. Conferido por fora logo depois da troca.",
  },
  {
    id: "lint-de-volta",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "bastidores",
    titulo: "A revisão de código automática voltou a rodar inteira",
    texto:
      "O \"npm run lint\" parava logo no começo com \"could not find plugin react-hooks\": a regra do React valia também para os scripts .cjs de conferência, que o Next não cobre. A regra passou a valer só onde o plugin existe, e os scripts .cjs ganharam a mesma exceção dos .js de linha de comando. Resultado: o projeto inteiro em 1 minuto, 0 erros e 0 avisos — os dois avisos antigos eram exceções de propósito (o contexto dos casos e a importação automática do Wootric) e ganharam o motivo escrito ao lado, conferido que nenhuma lia valor velho. E uma conferência nova, \"check:tema-escuro\", impede que um tom de texto forte entre sem a versão escura.",
  },
  {
    id: "texto-crase-e-busca-do-popup",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "extensao",
    titulo: "\"Responder às 12\", com crase, e a busca do popup sem texto cortado",
    texto:
      "A alavanca do dia dizia \"Responder as 12 sem resposta pública\" — responder pede \"a\", e \"a + as\" é \"às\". Corrigido ali (popup, Meu dia e painel), na dica do assistente e no passo 3 da Calculadora. E o campo de busca do popup cortava o próprio texto de ajuda (\"…nome ou protoco\"); agora diz só \"Telefone, nome ou protocolo\", como no painel.",
    onde: "Extensão → popup; Meu dia; Calculadora",
  },
  {
    id: "vazio-falso-agenda-e-cadastros",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Agenda e cadastros não dizem mais \"nada\" enquanto carregam",
    texto:
      "Uma varredura nova fotografou o texto de 23 telas durante a carga e comparou com o final: frase de vazio que aparece e depois some é vazio falso. Além de Causas raiz, ela achou a Agenda (\"Nada marcado e nenhum prazo vencendo neste dia\" antes de os compromissos chegarem) e as cinco listas de Configurações — categorias, subcategorias, checklist, etiquetas e times —, que diziam \"Nenhum… encontrado\" nos primeiros segundos. Todas passam a mostrar as linhas de carregando até os dados chegarem.",
    href: "/agenda",
  },
  {
    id: "causas-semana-e-voz",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Causas raiz: \"A semana\" espera os dados, e a Voz do cliente cita o cliente",
    texto:
      "Ao abrir a tela, as quatro frentes de \"A semana: o que subiu\" diziam \"Nada classificado nesta semana\" por alguns segundos — e então aparecia a causa da semana. Agora o quadro mostra que está carregando até as reclamações, o NPS e o Google chegarem. Na \"Voz do cliente para o Produto\", a frase das Redes era a mensagem da automação do Slack (\"Olá @Carlos Isaac Cliente Janaina entrou em contato…\"), que é como os atendimentos antigos ficaram gravados; a citação passa a sair sem a menção e sem o \"Olá\", do mesmo jeito que a captura nova já grava.",
    href: "/causas-raiz",
  },
  {
    id: "clientes-estabelecimentos-em-lotes",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Clientes e Estabelecimentos abrem com 60 cartões e \"mostrar mais\"",
    texto:
      "As duas grades desenhavam a base inteira de uma vez — 244 estabelecimentos e cerca de 300 clientes, de 9 a 10 mil elementos na tela, o que pesava ao rolar e ao filtrar. Agora entram 60 e um \"Mostrar mais 60 · faltam 184\" no fim. Busca, filtros, ordenação e os números do topo continuam valendo para a base toda.",
    href: "/estabelecimentos",
  },
  {
    id: "respostas-nome-e-seu-nome",
    dia: "2026-10-07",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Respostas prontas: [NOME] e [SEU NOME] já saem preenchidos",
    texto:
      "Os textos de WhatsApp foram escritos com colchete — \"Oi, [NOME]! Aqui é o [SEU NOME]\" — e só {{cliente}} era trocado sozinho. Com o caso aberto, a pessoa apagava o colchete e digitava um nome que estava na tela. Agora [NOME] sai com o primeiro nome do consumidor e [SEU NOME] com o primeiro nome de quem está escrevendo, no atalho de respostas da extensão e na resposta pública do caso. Sem o nome, o colchete fica e o aviso de \"faltam trechos\" continua cobrando; [NOTA] e os pedidos longos seguem para você escrever.",
    href: "/base-conhecimento",
  },
  {
    id: "escuro-texto-forte",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "No tema escuro, cinco tons de texto que sumiam voltaram a aparecer",
    texto:
      "O título \"Lembretes de segurança\" em Ferramentas e acessos era marrom-escuro sobre fundo escuro — o aviso estava lá e não se lia. A causa era geral: o tom mais forte de âmbar, verde, violeta e o azul dos quadros de destaque não tinham versão escura. Uma varredura em todas as telas achou os cinco e todos ganharam a inversão: os quadros de destaque da Documentação, o guia do encerramento do NPS, o roteiro do Primeiro acesso, a chance de cancelar na Retenção e o balão das nossas mensagens nas Conversas.",
    href: "/ferramentas",
  },
  {
    id: "mensalidade-x100",
    dia: "2026-10-07",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Abrir e salvar um estabelecimento não multiplica mais a mensalidade por 100",
    texto:
      "O formulário de estabelecimento abria a mensalidade como \"209.99\" e, ao salvar, tratava o ponto como milhar: bastava abrir e salvar, sem mexer no valor, para R$ 209,99 virar R$ 20.999. Aconteceu com a Kantinho Burger, que passou a ser sozinha toda a \"receita recorrente\" e toda a \"receita em risco\" da tela. Agora o campo abre como \"209,99\", e a leitura entende \"209.99\" digitado com ponto como decimal — no estabelecimento, no Impacto e no preço dos Planos, que tinham a mesma conta. O valor já gravado da Kantinho Burger continua R$ 20.999 até alguém corrigir na ficha. E o aviso de reclamações sem estabelecimento passou a dizer que o vínculo se faz sozinho pelo CPF ou CNPJ — mandava vincular caso a caso.",
    href: "/estabelecimentos",
  },
  {
    id: "jornada-sem-nota-nao-e-detrator",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Jornada: quem não deu nota não é detrator",
    texto:
      "O cliente sem nenhuma nota — nem no Reclame Aqui, nem no NPS, nem no Google — ficava com média 0 e entrava como \"Detrator\". A Jornada contava 218 detratores; 79 eram só quem ainda não avaliou. Agora são 139, e o cartão desse cliente não mostra mais \"★ 0\", que parecia uma nota péssima. A reclamação não avaliada também deixou de pesar na média. E o quadro mostra linhas pulsando enquanto carrega, em vez de \"Nenhum cliente\" em todas as colunas.",
    href: "/jornada",
  },
  {
    id: "analytics-espera-a-base",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Analytics, Impacto e Projetos também esperam os dados",
    texto:
      "A Análise da operação abria com \"0 de 0 casos no recorte\", \"Nenhum responsável atribuído ainda\", \"Sem dados para exibir\" e \"Nenhuma causa raiz marcada nos últimos 90 dias\" — o Impacto, com \"Nenhum tipo cadastrado\", e o quadro de Projetos, com \"Nenhuma iniciativa\" em todas as colunas. Uma amostragem do que cada tela mostra no primeiro instante, comparada com o que mostra depois, achou os dois; agora esperam a base. As outras 25 telas amostradas já não afirmavam nada antes da hora.",
    href: "/analytics",
  },
  {
    id: "meu-dia-nao-afirma-na-carga",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "O Meu dia e o Dashboard não dizem \"nada pendente\" antes de saber",
    texto:
      "Nos primeiros segundos, o Meu dia dizia \"Nada vencendo, ninguém parado e nenhum sinal de crise\", \"Nada pendente que mova a nota\" e a conquista \"Nenhum prazo estourado\" — com 188 prazos estourados, que apareciam depois. O Dashboard fazia o mesmo com \"Nenhum caso crítico em aberto\", \"Nada pendente para hoje\" e \"Nenhum resultado financeiro\"; a Agenda, Clientes, Estabelecimentos, Impacto, Respostas prontas e Processos, com as listas vazias. Agora cada bloco mostra linhas pulsando até os dados chegarem, e só então diz o que tem — ou que não tem.",
    href: "/meu-dia",
  },
  {
    id: "vence-hoje-concordancia",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "\"e mais 1 vence ainda hoje\"",
    texto:
      "O aviso de prazos dizia \"e outros 1 vencem ainda hoje\" e \"1 prazo vencem hoje\". Agora concorda com o número, aqui e no que o assistente lê sobre o dia.",
    href: "/meu-dia",
  },
  {
    id: "telefone-legivel-nas-fichas",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "Telefone legível nas fichas",
    texto:
      "A ficha do caso, a do cliente, a do estabelecimento, a conversa guardada, a importação, o disparo em lote e a campanha do Prêmio mostravam o número como estava gravado — \"11960599984\", \"+5511960599984\". Agora \"(11) 96059-9984\" e \"+55 11 96059-9984\". O mascarado da base e o de outro país ficam como vieram.",
  },
  {
    id: "indicadores-sem-zero-na-carga",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Nenhum indicador diz \"0\" enquanto carrega",
    texto:
      "Nos primeiros segundos de cada tela os números apareciam zerados: o Dashboard abria com \"0/10 · Não recomendada\", o NPS com \"0 respostas\" e \"0 fora do prazo\", a Agenda com \"0 de 0\". Quem olhava primeiro acreditava. Agora o lugar do número pulsa até o dado chegar — em 13 telas: Dashboard, Reclame Aqui, NPS, Redes Sociais, Agenda, Clientes, Estabelecimentos, Impacto, Jornada, Processos, Projetos, Base de conhecimento e Analytics. A nota do Reclame Aqui aparece na hora quando o número do portal já está gravado.",
    href: "/dashboard",
  },
  {
    id: "ficha-carregando-nao-e-inexistente",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Ficha de cliente e de estabelecimento não acusa \"não encontrado\" na carga",
    texto:
      "Abrir o link de um cliente ou de um estabelecimento num navegador recém-aberto mostrava \"Cliente não encontrado\" até a base chegar — e quem estava com pressa voltava. Agora diz \"Carregando o cliente…\" e só acusa a ausência depois que a base inteira chegou, como a ficha do caso já fazia.",
    href: "/clientes",
  },
  {
    id: "nps-sem-tratativa-explicado",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "nps",
    titulo: "O filtro \"Sem tratativa\" explicado como é",
    texto:
      "A dica do filtro dizia \"promotores sem comentário: não abrem ciclo\" — regra que deixou de existir em 05/10, quando todo promotor passou a entrar na fila. Agora diz o que o filtro mostra: as respostas encerradas em lote, sem ninguém atender, que contam no NPS e não estão na fila.",
    href: "/nps",
  },
  {
    id: "plural-de-verdade",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "\"1 reclamação\" e \"5 reclamações\", nunca \"reclamação(ões)\"",
    texto:
      "Mais de 440 textos em 132 telas, avisos, relatórios e respostas do assistente usavam o plural com parênteses — \"2 caso(s)\", \"1 detrator(es)\", \"3 dia(s)\". Agora cada um usa o número que está ao lado: \"1 caso\", \"2 casos\".",
  },
  {
    id: "ficha-aba-triagem",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "A ficha manda para a aba que existe",
    texto:
      "Os textos da ficha e do Analytics mandavam para \"a aba Investigação\", que se chama Triagem desde a tela de triagem; o cartão dentro dela também. E o bloco de contatos mostrava \"Nenhum contato registrado\" e \"Carregando contatos…\" ao mesmo tempo — o segundo só aparece agora quando há contato a carregar.",
  },
  {
    id: "ra-telas-esperam-a-base",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "As telas do Reclame Aqui não mostram nota zero enquanto carregam",
    texto:
      "Nos primeiros segundos, o Índice pintava \"Não recomendada · 0\" e escrevia \"Resposta em 0%: meta cumprida\" e \"Mais 50 avaliações para o mínimo de 50\" — antes de virar \"RA1000 · 8,8\". A Análise, os Gráficos, a Calculadora, a Triagem e o Pedir avaliação faziam o mesmo com os seus números. Agora as seis esperam a base com \"Carregando as reclamações…\" e só então mostram a conta.",
    href: "/reclame-aqui/indice",
  },
  {
    id: "pesos-da-nota-certos",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Os pesos da nota explicados como a conta faz",
    texto:
      "A fórmula da plataforma é a oficial — resposta 20%, média das notas 30%, solução 30%, voltaria 20% —, mas os textos diziam outra coisa. O assistente de IA recebia \"nota do consumidor 20%\" e \"voltaria 30%\", trocados, e aconselhava em cima disso. O Meu dia e a análise de respostas diziam \"solução e voltaria pesam 30% cada\". E a aba Avaliação e o histograma diziam \"notas de 7 a 10 contam como promotor no cálculo\", corte que só existe como palpite na Calculadora. E cinco lugares — o Dashboard, o painel do Reclame Aqui, a aba Avaliação, o aviso do sino e a sugestão da extensão — chamavam a resposta pública de \"o item de maior peso na nota\"; ela pesa 20%, e o que vale dizer é que é o único item que depende só de nós. Agora todos dizem o que a conta usa, e o assistente lê os pesos da mesma constante do cálculo.",
  },
  {
    id: "checklist-de-verdade",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "O checklist de resolução grava e enxerga o caso",
    texto:
      "As marcas do checklist viviam só na tela: marcar e recarregar perdia tudo, e nada foi gravado até hoje. Ele também não enxergava o caso — \"Cliente contatado: pendente\" com o 1º contato registrado na mesma ficha —, dizia \"Concluído por\" o dono do caso fosse quem fosse que marcou, e dava tudo como cumprido só porque o caso estava encerrado. Agora o que o caso registra marca sozinho, dizendo de onde (\"Pelo registro: 1º contato registrado\", \"causa raiz: Atendimento\"), e não se desmarca à mão; o resto, como \"Reclamação original lida\", vai para o banco com quem marcou e quando. Na reclamação conferida, foi de 0 para 3 de 8.",
    onde: "Ficha do caso → Triagem → Checklist de resolução",
  },
  {
    id: "prazo-venceu",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "\"Venceu\", e não \"Vence\", para prazo que já passou",
    texto:
      "Em Criticidade e prazo, um caso com a solução atrasada 38 dias úteis mostrava \"Vence qui, 13/08\" — como se fosse adiante. Agora diz \"Venceu\", em vermelho.",
  },
  {
    id: "historico-de-trocas",
    dia: "2026-10-06",
    tipo: "novo",
    frente: "reclame-aqui",
    titulo: "O histórico do caso diz quem trocou o responsável e a etapa",
    texto:
      "Três reclamações reais apareceram com o usuário de teste \"Conferência\" como responsável, e não havia como saber desde quando nem por quem: o histórico do caso era montado só das datas, das movimentações e dos contatos. A tabela de eventos existia no banco e nada gravava nela. Agora toda troca de responsável ou de etapa — pela ficha, pelo quadro ou pela extensão — fica no Histórico, com \"de → para\" e quem trocou. Vale daqui para a frente.",
    onde: "Ficha do caso → Histórico",
  },
  {
    id: "ra-respondida-nao-e-encerrado",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Caso respondido e ainda aberto não aparece como \"Encerrado\"",
    texto:
      "Na Triagem e no quadro, a reclamação aguardando a nossa réplica mostrava o relógio como \"Encerrado\" logo acima de \"O consumidor respondeu no portal: responda a réplica\". O relógio para quando há resposta pública, mas o caso não acabou: agora diz \"Respondida no portal\", e \"Encerrado\" fica para o que está de fato encerrado.",
    href: "/reclame-aqui/triagem",
  },
  {
    id: "ra-protocolo-como-e",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Protocolo com a grafia do portal em toda tela",
    texto:
      "O protocolo do Reclame Aqui distingue maiúscula de minúscula (RA-7nIYAcGmxS9RRgYD). Em \"Pedir avaliação\" ele aparecia todo em maiúsculas — RA-MPDZCGFW-TNKWAZI —, diferente das outras telas e do portal, e assim também no título da prova de uma conversa. Agora aparece como é.",
    href: "/reclame-aqui/avaliacoes",
  },
  {
    id: "ra-idade-no-plural",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "\"5 meses\", e não \"5 mês\"",
    texto:
      "A idade curta dos cartões do quadro e da Triagem dizia \"5 mês\" e \"2 ano\". Continua curta para caber, agora no plural certo.",
    href: "/reclame-aqui",
  },
  {
    id: "ra-uma-lista-de-telas",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "As telas do Reclame Aqui numa lista só, numa fileira só",
    texto:
      "As abas do módulo eram 12 em duas fileiras, e o menu lateral tinha outra lista, com itens diferentes — Categorias só no menu; Triagem, Índice e Respostas só nas abas. Agora as duas mostram as mesmas 13 telas, na mesma ordem, agrupadas em Trabalhar, Acompanhar e Ajustar. As abas cabem numa fileira e rolam de lado na tela estreita, com a aba aberta sempre à vista.",
    href: "/reclame-aqui",
  },
  {
    id: "ra-cartao-mais-limpo",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "Cartão do quadro mais limpo",
    texto:
      "O próximo passo deixou de ser uma pílula com a frase inteira e virou uma linha de ação logo abaixo do cliente (\"→ Confirme com o cliente se tudo voltou a funcionar\"). \"Respondida\" virou um \"✓ 29/09\" discreto — quase todo caso depois do Novo está respondido, e a pílula verde em todos virava ruído —, e \"Marcar respondida\" só aparece ao passar o mouse. Os selos que sobram são só de estado: prazo, sem notícia, completar.",
    href: "/reclame-aqui",
  },
  {
    id: "ra-filtros-em-uma-linha",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "Filtros do quadro em uma linha",
    texto:
      "A barra tinha três fileiras de seletores. Ficaram à vista os do dia a dia — busca, situação, status, \"Este mês\" e \"30 dias\" e os filtros salvos —, e estabelecimento, categoria, etiqueta, responsável e datas foram para \"Mais filtros\". Com algum deles em uso, a fileira já abre aberta e o botão mostra quantos, para nenhum filtro ficar escondido.",
    href: "/reclame-aqui",
  },
  {
    id: "ficha-botoes-de-um-jeito-so",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "reclame-aqui",
    titulo: "Botões da ficha do caso com um estilo só",
    texto:
      "O cabeçalho da reclamação misturava três estilos e três alturas de botão — contorno roxo em Página pública e Área da empresa, neutro nos outros, cada um de um tamanho. Agora todos têm a mesma altura e o mesmo contorno; só o WhatsApp fica preenchido, como ação principal, e o Excluir virou um ícone discreto no fim da fileira.",
    href: "/reclame-aqui",
  },
  {
    id: "trilha-obrigatorios",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Trilha: \"1 de 6 obrigatórios\", com os opcionais marcados",
    texto:
      "O contador dizia \"1 de 6 passos\" com oito passos na tela, e parecia conta errada: dois são opcionais no caso (persistência no contato e resolução interna) e não entram na conta. Agora diz \"obrigatórios\", explica ao passar o mouse, e os passos opcionais trazem \"· opcional\" — o tracejado que deveria marcá-los não aparecia.",
    href: "/reclame-aqui",
  },
  {
    id: "rotulos-iguais-ao-menu",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "O rótulo de cada tela é o grupo dela no menu",
    texto:
      "O texto pequeno acima do título de cada tela não tinha padrão — \"Rotina\", \"Visão geral\", \"Operação\", \"Base de pessoas\", \"Evolução contínua\", \"Módulo\", \"Atendimento\" — e o NPS aparecia como \"Inteligência\" estando em Frentes no menu. Agora cada tela mostra o grupo em que está no menu (Hoje, Frentes, Pessoas e contas, Inteligência, Conhecimento), e as telas internas de um módulo mostram o nome dele.",
  },
  {
    id: "virgula-nas-tabelas",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "Vírgula na Jornada, nas métricas diárias e na medição da IA",
    texto:
      "A Jornada do Cliente mostrava a nota média como \"3.5\", a tabela de métricas diárias da Analytics como \"8.49\", \"83.3%\" e \"361.0\", e a medição da IA em Configurações como \"1.4 s\". Agora tudo com vírgula; a exportação da planilha continua com o número cru.",
    href: "/jornada",
  },
  {
    id: "proximo-passo-em-pilula",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "O próximo passo flutuante não cobre mais a tela",
    texto:
      "O cartão do próximo passo nascia aberto, com 300 px, por cima do quadro, das tabelas e dos formulários em toda tela. Agora nasce como a pílula \"Próximo passo · 202\" no canto, com o ponto âmbar quando há atraso; um clique abre, e quem abrir fica com ele aberto. O lembrete de foco continua abrindo o cartão sozinho.",
  },
  {
    id: "placar-encerrados-com-tratativa",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "nps",
    titulo: "Placar: \"ciclos encerrados\" conta só o que teve tratativa",
    texto:
      "O placar do Meu dia dizia \"88 ciclos de NPS encerrados, −519 que a semana passada\" em vermelho: em 30/09 a importação fechou 520 respostas de uma vez como \"Sem tratativa\", e o placar contava isso como trabalho. Agora vale a mesma regra do NPS por ciclo — o lote sem tratativa fica de fora —, e o número passou a \"87, +11 que a semana passada\". A conquista \"ciclos encerrados com a tratativa registrada\" segue a mesma conta.",
    href: "/meu-dia",
  },
  {
    id: "dias-uteis",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "\"10 dias úteis\", e não \"10 dias útil(eis)\"",
    texto: "No Meu dia, o aviso de cliente sem notícia e a sequência da rotina ainda diziam \"dias útil(eis)\".",
    href: "/meu-dia",
  },
  {
    id: "nota-do-periodo-so-do-periodo",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "A nota de um mês conta só as avaliações daquele mês",
    texto:
      "Na Análise, ao escolher 30 dias, um trimestre ou um intervalo (um mês, por exemplo), a nota juntava as reclamações abertas no período com as avaliações que chegaram depois — em abril/2026 eram 20 avaliações, 12 feitas em outros meses, e a nota saía 8,4 onde as de abril davam 6,9. Agora o período conta só as avaliações feitas dentro dele, e a nota de cada mês é a mesma da Análise, dos Gráficos, do Índice e da extensão. A janela oficial de 6 e 12 meses não muda: continua a conta do portal. Fora dela, o cartão se chama \"Nota do período\", e o histograma também usa as avaliações do período.",
    href: "/reclame-aqui/analytics",
  },
  {
    id: "login-mais-leve",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "plataforma",
    titulo: "A tela de entrar ficou leve",
    texto:
      "Sem ninguém logado, a tela de login carregava a plataforma inteira por trás e disparava oito leituras ao servidor a cada abertura — reclamações, cadastros, filtros, preferências —, todas recusadas por falta de sessão. Agora login e cadastro abrem só com o tema e os avisos; o resto carrega depois de entrar. (Num primeiro momento isso fez a tela de destino quebrar logo depois do código de duas etapas; corrigido no mesmo dia: a tela leve vale só ao abrir o login, nunca no envio que redireciona.)",
    href: "/login",
  },
  {
    id: "falta-um",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "plataforma",
    titulo: "\"Falta 1 tentativa\", e não \"Faltam 1\"",
    texto:
      "Com o plural certo, a concordância apareceu: \"Faltam 1 peça\", \"Faltam 1 tentativa\". Agora o verbo acompanha o número no dossiê, no guia do NPS, nas Redes, no Prêmio, no Plano de ação e nas respostas do assistente.",
  },
  {
    id: "assistente-object-object",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Assistente: \"faltam [object Object]\"",
    texto:
      "Perguntado sobre o caminho até uma nota, o assistente respondia \"faltam [object Object] avaliações nota 10\". Agora diz o número — e, quando não dá para chegar, o motivo: não sobram reclamações sem avaliação no período, ou o teto é o índice de resposta.",
    href: "/assistente",
  },
  {
    id: "plano-metas-sem-piscar",
    dia: "2026-10-05",
    tipo: "correcao",
    frente: "reclame-aqui",
    titulo: "Metas do plano voltam sem piscar",
    texto:
      "Depois de gravar as metas do mês, a tabela desenhava uma vez com o rascunho antigo e logo outra com o gravado. Agora troca de uma vez só.",
    href: "/reclame-aqui/plano",
  },
  {
    id: "novidades-item-a-item",
    dia: "2026-10-05",
    tipo: "novo",
    frente: "plataforma",
    titulo: "Novidades item a item, sem número de versão",
    texto:
      "Esta tela: cada mudança da revisão é um item — novo, melhorou ou corrigido —, com o que era, o que ficou e onde está, com busca e filtro. A aplicação fica em 1.0, e o ponto de \"novo\" no menu passa a contar pelo dia, não pela versão.",
    href: "/novidades",
  },

  /* ---------------- por dentro ---------------- */
  {
    id: "conferir-tudo",
    dia: "2026-10-06",
    tipo: "novo",
    frente: "bastidores",
    titulo: "Todas as conferências com um comando",
    texto:
      "São mais de 150 conferências e não havia jeito de rodar todas: depois de uma mudança grande, a regressão aparecia dias depois numa que ninguém lembrou. Agora \"npm run conferir\" roda as 123 que só leem, seis por vez, em pouco mais de um minuto, e diz quais falharam e quais ficaram de fora (as que gravam no banco ou falam com o servidor). Todas passaram.",
  },
  {
    id: "conferir-tempo-sozinho",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "bastidores",
    titulo: "Conferência de tempo roda sozinha",
    texto:
      "A conferência de desempenho mede o tempo das consultas; rodando ao lado de outras cinco, o tempo inflava e ela falhava sem motivo. No \"npm run conferir\" ela agora roda por último, sozinha. E as conferências rodam quatro por vez, não seis: com seis o banco recusava conexão; o que falhar em paralelo roda de novo, sozinho, antes de ser dado como falha.",
  },
  {
    id: "dependencia-sharp",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "bastidores",
    titulo: "Falha de segurança no tratamento de imagens corrigida",
    texto:
      "Saiu um alerta de gravidade alta para a biblioteca de imagens que o Next usa (sharp 0.35.4, por uma falha no leitor de SVG). Atualizada para 0.35.5 — a mesma faixa que o Next pede, sem mexer em mais nada. A conferência de dependências voltou ao verde.",
  },
  {
    id: "conferencia-das-barras",
    dia: "2026-10-06",
    tipo: "novo",
    frente: "bastidores",
    titulo: "Conferência das expressões sem barra",
    texto:
      "Uma expressão como /^d{4}-d{2}-d{2}$/ compila e não funciona — foi o que quebrou a exportação de métricas sem nenhum aviso. A conferência nova lê todas as expressões do código e acusa \\d, \\s e \\w que perderam a barra.",
  },
  {
    id: "lint-mais-rapido",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "bastidores",
    titulo: "A conferência do código caiu de mais de 1 hora para 2,5 minutos",
    texto:
      "O verificador de código varria também a cópia compilada do servidor de testes. Fora dela, o mesmo verificador termina em 2 min 34 s — e os 11 erros que apareceram no Plano de ação foram corrigidos.",
  },
  {
    id: "dependencia-source-map",
    dia: "2026-10-06",
    tipo: "correcao",
    frente: "bastidores",
    titulo: "Nenhuma dependência com falha conhecida sem decisão",
    texto:
      "Uma biblioteca usada para montar o CSS (source-map-js) tinha uma falha publicada de travamento por arquivo malformado; foi para a versão corrigida. As outras quatro da lista são do instalador do banco, que não roda em produção, e seguem com o motivo escrito.",
  },
  {
    id: "contas-conferidas",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "bastidores",
    titulo: "Contas conferidas de novo contra a base real",
    texto:
      "Nota do Reclame Aqui, calculadora, índice, plano de ação (a previsão erra em média 0,2 ponto contra os meses fechados), prazos em horas úteis com feriados, ciclos do mês, metas e períodos: todas as provas passaram. As telas principais abrem dentro da meta de 1,5 s.",
  },
  {
    id: "extensao-provada-site-a-site",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "bastidores",
    titulo: "O que a extensão promete, provado site a site",
    texto:
      "As 17 provas dos leitores de página passaram: Reclame Aqui (pública e área da empresa), WhatsApp (conversa, número, selos de espera, guardar sozinho), Crisp, Portal Cardápio Web, Google, planilha e Slack das Redes, disparos, prazos, identificação do contato e o atalho de respostas ao lado da caixa de mensagem.",
  },
  {
    id: "conferencias-em-dia",
    dia: "2026-10-06",
    tipo: "melhoria",
    frente: "bastidores",
    titulo: "Todas as conferências de novo no verde",
    texto:
      "Rodadas as 117 conferências que só leem a base. Dez estavam vermelhas por motivo errado — esperavam o texto antigo, com o plural entre parênteses, não conheciam as tabelas novas do Plano de ação e da revisão de categorias, ou contavam um caso do Instagram na métrica diária do Reclame Aqui. A conta estava certa em todas; as conferências foram acertadas para continuar valendo de alarme.",
  },
  {
    id: "bancada-do-painel",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "bastidores",
    titulo: "Bancada da extensão de volta, com popup e opções",
    texto:
      "A página que abre o painel da extensão fora do Chrome, com dados reais, carregava só um arquivo desde que a ponte de áudio entrou. Voltou a carregar o painel inteiro, relê os arquivos a cada atualização e agora mostra também o popup e as opções.",
  },
  {
    id: "conferencias-da-extensao",
    dia: "2026-10-05",
    tipo: "melhoria",
    frente: "bastidores",
    titulo: "Conferências da extensão sem alarme falso",
    texto:
      "A conferência de fiação passou a ler também os pedidos do popup (o vigia aparecia como \"tratador sem quem chame\"), e a de segurança do HTML reconhece os ícones, o plural e o número formatado como seguros pela forma.",
  },
];

/** O que é novo para quem viu a página pela última vez no dia `vista`. */
export function mudancasDesde(mudancas: Mudanca[], vista: string | null) {
  return new Set(mudancas.filter((m) => !vista || m.dia > vista).map((m) => m.id));
}

export function diaDaUltimaMudanca() {
  return MUDANCAS.reduce((maior, m) => (m.dia > maior ? m.dia : maior), "");
}

/** Busca sem acento e sem caixa no título, no texto e no "onde". */
export function buscarMudancas(mudancas: Mudanca[], termo: string) {
  const normalizar = (s: string) =>
    s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const t = normalizar(termo.trim());
  if (!t) return mudancas;
  return mudancas.filter((m) => normalizar(`${m.titulo} ${m.texto} ${m.onde ?? ""}`).includes(t));
}

const MESES_DA_MUDANCA = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const diasEntre = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

/** "Hoje", "Ontem", "Esta semana", "Semana passada", "Outubro", "Setembro de 2025". */
export function periodoDaMudanca(dia: string, hoje: string) {
  const d = diasEntre(dia, hoje);
  if (d <= 0) return "Hoje";
  if (d === 1) return "Ontem";
  if (d <= 6) return "Esta semana";
  if (d <= 13) return "Semana passada";
  const mes = MESES_DA_MUDANCA[Number(dia.slice(5, 7)) - 1];
  const nome = mes.charAt(0).toUpperCase() + mes.slice(1);
  return dia.slice(0, 4) === hoje.slice(0, 4) ? nome : `${nome} de ${dia.slice(0, 4)}`;
}
