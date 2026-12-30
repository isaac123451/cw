/**
 * Configuração da extensão, em um lugar só.
 *
 * O service worker, o popup e a tela de opções leem daqui. Os scripts
 * de conteúdo **não** — eles nunca falam com a rede nem com o storage
 * direto; perguntam ao service worker. É o padrão do Manifest V3: um
 * script de conteúdo roda dentro da página do WhatsApp e não deve ter
 * nas mãos nem o endereço nem o cookie da sessão.
 */

/**
 * Onde o CW Reputação mora (30/12/2026).
 *
 * São dois endereços conhecidos, e os dois estão no manifesto: trocar de um
 * para o outro é um clique, sem o Chrome pedir permissão. Outro endereço
 * (o app publicado, por exemplo) continua valendo, digitado nas Opções.
 */
export const PLATAFORMAS = [
  {
    id: "lovable",
    nome: "CW Reputação novo",
    detalhe: "No Lovable da empresa. Usa o seu login de lá.",
    base: "https://id-preview--93ec1996-4829-4b25-8eaf-149f71d46033.lovable.app",
  },
  {
    id: "vercel",
    nome: "CW Reputação antigo",
    detalhe: "cw-rho-eight.vercel.app",
    base: "https://cw-rho-eight.vercel.app",
  },
];

/** O Lovable pede o login dele antes de deixar a página passar. */
export function ehLovable(base) {
  try {
    return /\.lovable\.(app|dev)$/i.test(new URL(base).hostname);
  } catch {
    return false;
  }
}

export const PADROES = {
  /** Endereço da plataforma. Quem já usa a extensão fica no que escolheu. */
  base: PLATAFORMAS[0].base,

  /** Abrir o painel sozinho ao entrar numa conversa reconhecida. */
  autoAbrir: false,

  /**
   * Tema: "auto", "claro" ou "escuro".
   *
   * Três estados, e não um interruptor: quem trabalha o dia inteiro no
   * WhatsApp Web escuro quer o painel escuro junto, mas quem alterna
   * entre telas claras e escuras quer poder fixar. "auto" segue o
   * sistema.
   */
  tema: "claro",

  /** Largura da gaveta em pixels, ajustável arrastando a borda. */
  largura: 380,

  /**
   * Empurrar a página para o lado enquanto a gaveta está aberta.
   *
   * Ancorada, a gaveta fica por cima do site — e no WhatsApp Web é
   * justamente a coluna das mensagens que ela cobre. Ligado, o site se
   * redesenha mais estreito, como faz com qualquer barra lateral de
   * navegador. Vale só para a gaveta ancorada: solta, ela já é janela
   * flutuante e o empurrão só encolheria a página sem motivo.
   */
  empurrar: true,

  /**
   * Manter o painel aberto.
   *
   * O WhatsApp Web reescreve a árvore da página em algumas navegações,
   * e o painel precisa se remontar quando isso acontece — remontado, ele
   * nascia fechado, o que parecia uma minimização espontânea. Com isto
   * ligado, ele volta aberto, do jeito que estava.
   */
  fixado: false,

  /**
   * Posição da janela quando solta do canto, em pixels.
   *
   * `null` significa ancorada à direita, que é o padrão. Vira
   * `{ x, y }` no momento em que alguém arrasta o cabeçalho.
   */
  posicao: null,

  /**
   * Onde o botão redondo fica, em cada site (Fase 28).
   *
   * `{ "web.whatsapp.com": { x, y } }` — o canto de cima à esquerda do
   * botão, em pixels da janela. O site que não está aqui usa o canto de
   * baixo à direita. Por site porque o botão atrapalha coisas diferentes
   * em cada um: o campo de mensagem no WhatsApp, o chat no Crisp.
   */
  botaoPorSite: {},

  /** Contador de pendências no ícone da extensão. */
  contador: true,

  /** Aviso de área de trabalho, no máximo uma vez por dia. */
  aviso: true,

  /**
   * Cobrança das etapas do fluxo.
   *
   * Quem define o intervalo é cada etapa, na tela de fluxo. Isto aqui é
   * só o interruptor geral — para quem quer silêncio numa tarde sem
   * precisar desconfigurar o quadro inteiro.
   */
  lembretes: true,

  /**
   * Prazo estourando avisa (1.80): uma notificação quando o prazo de um
   * caso seu (ou sem responsável) entra em atenção e quando estoura.
   */
  prazos: true,

  /**
   * Etiquetas na lista de conversas do WhatsApp (1.84): "Reclame Aqui",
   * "Redes sociais", "Detrator · NPS" ao lado do nome.
   */
  etiquetasLista: true,

  /**
   * A revisão da mensagem enquanto se escreve no WhatsApp (22/10/2026):
   * correção, o que piora a relação, dica de retenção e "Melhorar com IA".
   */
  revisaoDaMensagem: true,

  /**
   * O cartão pequeno do caso no WhatsApp (22/10/2026): reclamação ou NPS
   * em aberto da conversa, com prazo, num canto — o painel a um clique.
   */
  cartaoNoWhatsapp: true,

  /**
   * Conversas sem resposta no Meu dia (1.108): a lista do WhatsApp manda
   * ao CW quem espera resposta e há quantos minutos — só nome ou número,
   * nunca mensagem.
   */
  esperaNoMeuDia: true,

  /**
   * Completar o quadro só de abrir a reclamação na área da empresa (1.86).
   * O servidor só preenche o que está vazio. Desligado, volta a caixa com
   * o botão "Completar no quadro".
   */
  completarSozinho: true,

  /**
   * O vigia do Reclame Aqui: ler o portal ao abrir a plataforma e,
   * desde a 1.86, sozinho a cada meia hora com o Chrome aberto.
   *
   * Ligado por padrão, porque é o que faz a reclamação nova chegar ao
   * quadro sem ninguém importar planilha. Desligado, a leitura só sai
   * pelo botão — para quem só consulta, ou está numa conexão cara (cada
   * leitura baixa a lista do portal, perto de 230 KB).
   */
  vigia: true,

  /**
   * IA do dia pelo relógio da extensão (04/11/2026): a cada 30 min, junto
   * com o vigia, pede a rodada da IA — que antes só rodava com a
   * plataforma aberta.
   */
  iaDoDia: true,
};

export const CHAVE = "cw-reputacao-config";

export async function lerConfig() {

  const guardado = await chrome.storage.sync.get(CHAVE);

  return { ...PADROES, ...(guardado[CHAVE] ?? {}) };
}

export async function gravarConfig(parcial) {

  const atual = await lerConfig();

  const novo = { ...atual, ...parcial };

  await chrome.storage.sync.set({ [CHAVE]: novo });

  return novo;
}

/** Sem barra no fim: o resto do código sempre concatena com "/...". */
export function normalizarBase(valor) {

  const limpo = String(valor ?? "").trim();

  if (limpo === "") return "";

  const comEsquema = /^https?:\/\//i.test(limpo)
    ? limpo
    : `https://${limpo}`;

  try {
    const url = new URL(comEsquema);
    return `${url.protocol}//${url.host}`;
  } catch {
    return "";
  }
}

/** Padrão de permissão exigido para ler cookie e chamar a API. */
export function padraoDeOrigem(base) {
  return base ? `${base}/*` : "";
}
