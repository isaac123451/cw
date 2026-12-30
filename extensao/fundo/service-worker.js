import {
  ehLovable,
  gravarConfig,
  lerConfig,
  normalizarBase,
  padraoDeOrigem,
} from "../comum/config.js";

import { decidirAvisosDePrazo, dentroDoHorario, horaDeBrasilia } from "../comum/prazos.js";

import { ALARME_ATUALIZACAO, agendarAtualizacao, avisarSePlataformaMaisNova, conferirAtualizacao, voltarAsAbasAbertas } from "./atualizacao.js";

import {
  ehDesafio,
  enderecoDaEmpresa,
  enderecoDaLista,
  enderecoDaReclamacao,
  lerEmpresa,
  lerLista,
  lerListaPelosLinks,
  lerPainel,
  lerReclamacao,
} from "../comum/portal-ra.js";

/**
 * O service worker é o único que fala com o CW Reputação.
 *
 * Todo o resto da extensão — painel, popup, opções — manda uma mensagem
 * para cá. A concentração existe por dois motivos concretos:
 *
 * 1. **Cookie.** A sessão (`cw_session`) é `httpOnly`: página nenhuma
 *    consegue lê-la por JavaScript. Só a API `chrome.cookies`, que
 *    existe aqui e não no script de conteúdo.
 * 2. **Origem cruzada.** Desde o Manifest V3, script de conteúdo está
 *    sujeito a CORS como qualquer página. O service worker, não: ele
 *    atravessa por causa de `host_permissions`. Buscar daqui é o que
 *    faz a chamada funcionar sem afrouxar o servidor.
 */

const CAMINHOS = {
  sessao: "/api/extensao/sessao",
  contexto: "/api/extensao/contexto",
  resumo: "/api/extensao/resumo",
  caso: "/api/extensao/caso",
  lembretes: "/api/extensao/lembretes",
  conversa: "/api/extensao/conversa",
  nps: "/api/extensao/nps",
  mover: "/api/extensao/mover",
  fila: "/api/extensao/fila",
  anotar: "/api/extensao/anotar",
  detalhe: "/api/extensao/detalhe",
  agenda: "/api/extensao/agenda",
  triagem: "/api/extensao/triagem",
  resumoCaso: "/api/extensao/resumo-caso",
  pendencias: "/api/extensao/pendencias",
  salvarDossie: "/api/extensao/salvar-dossie",
  guardarConversa: "/api/extensao/guardar-conversa",
  tratativa: "/api/extensao/tratativa",
  conferirResposta: "/api/extensao/conferir-resposta",
  googleAvaliacao: "/api/extensao/google-avaliacao",
  whatsapp: "/api/extensao/whatsapp",
  respostas: "/api/extensao/respostas",
  raNovas: "/api/extensao/ra-novas",
  npsTelefones: "/api/extensao/nps-telefones",
  raVigia: "/api/extensao/ra-vigia",
  completar: "/api/extensao/completar",
  capturaRedes: "/api/extensao/captura-redes",
  sinais: "/api/extensao/sinais",
  completarPelaConversa: "/api/extensao/completar-pela-conversa",
  quemE: "/api/extensao/quem-e",
  vincularContato: "/api/extensao/vincular-contato",
  termometro: "/api/extensao/termometro",
  aprenderResposta: "/api/extensao/aprender-resposta",
  impacto: "/api/extensao/impacto",
  raCartao: "/api/extensao/ra-cartao",
  raLista: "/api/extensao/ra-lista",
  disparos: "/api/extensao/disparos",
  prazos: "/api/extensao/prazos",
  transcrever: "/api/extensao/transcrever",
  etiquetasLista: "/api/extensao/etiquetas-lista",
  raPainel: "/api/extensao/ra-painel",
  erro: "/api/extensao/erro",
  raSegmento: "/api/extensao/ra-segmento",
  esperaWhatsapp: "/api/extensao/espera-whatsapp",
  assistente: "/api/extensao/assistente",
  editarCaso: "/api/extensao/editar-caso",
  copiloto: "/api/extensao/copiloto",
  melhorarMensagem: "/api/extensao/melhorar-mensagem",
  slackAvisos: "/api/extensao/slack-avisos",
  iaDoDia: "/api/extensao/ia-do-dia",
  casoRapido: "/api/extensao/caso-rapido",
};

/**
 * Guarda respostas por pouco tempo.
 *
 * O DOM do WhatsApp se reescreve o tempo todo, e o detector dispara com
 * frequência. Sem isto, trocar de conversa e voltar renderia dezenas de
 * consultas iguais em poucos segundos.
 */
/**
 * Fresco por dois minutos; servível por trinta.
 *
 * Dois prazos porque são duas perguntas diferentes. Dentro do primeiro,
 * o dado é bom e a resposta sai sem tocar na rede. Entre um e outro, o
 * dado é **velho mas útil**: o painel desenha na hora com ele e pede
 * uma atualização em seguida — que é a diferença entre uma gaveta que
 * abre instantânea e uma que fica dois segundos em "Consultando…".
 */
const FRESCO_MS = 120_000;
const SERVIVEL_MS = 30 * 60_000;

/**
 * O cache mora no `chrome.storage.session`, não em memória.
 *
 * Isto era um `Map`, e o `Map` não sobrevivia: no Manifest V3 o service
 * worker é **encerrado depois de poucos segundos ocioso** e recriado na
 * próxima mensagem. Na prática quase nenhuma consulta acertava o cache,
 * e cada abertura do painel pagava a ida completa ao servidor — era boa
 * parte da lentidão que se sentia.
 *
 * `session` e não `local`: some ao fechar o navegador, que é o
 * comportamento certo para retrato de cliente. Nada de contato de
 * consumidor fica gravado em disco.
 */
const deposito =
  chrome.storage.session ?? chrome.storage.local;

/* A versão entra na chave: o que a versão anterior guardou pode não ter o que esta precisa. */
const VERSAO_DO_CACHE = chrome.runtime.getManifest?.()?.version ?? "";

function chaveDoCache(chave) {
  return `cache:${VERSAO_DO_CACHE}:${chave}`;
}

async function doCache(chave) {

  try {

    const nome = chaveDoCache(chave);

    const guardado = (await deposito.get(nome))[nome];

    if (!guardado) return null;

    const idade = Date.now() - guardado.em;

    if (idade > SERVIVEL_MS) {
      await deposito.remove(nome);
      return null;
    }

    return {
      dados: guardado.dados,
      vencido: idade > FRESCO_MS,
    };

  } catch {
    // Storage indisponível não pode derrubar a consulta.
    return null;
  }
}

async function guardar(chave, dados) {
  try {
    await deposito.set({
      [chaveDoCache(chave)]: { em: Date.now(), dados },
    });
  } catch {
    /**
     * Cota do storage estourada, por exemplo. Perder o cache é
     * aceitável; perder a resposta que já está em mãos, não.
     */
  }
}

/** Esquece tudo — depois de gravar, o retrato guardado envelheceu. */
async function limparCache() {
  try {
    const tudo = await deposito.get(null);

    const nossas = Object.keys(tudo).filter((k) =>
      k.startsWith("cache:")
    );

    if (nossas.length) await deposito.remove(nossas);
  } catch {
    /* nada a fazer */
  }
}

/* ============================================================
   CHAMADA
============================================================ */

class FalhaNaChamada extends Error {
  constructor(codigo, mensagem, extra = {}) {
    super(mensagem);
    this.codigo = codigo;
    Object.assign(this, extra);
  }
}

/**
 * `corpo` transforma a chamada em POST.
 *
 * Três rotas escrevem: a que cria reclamação a partir do que a extensão
 * leu no portal, a que registra a tratativa de NPS, e a que pede o
 * resumo da conversa (que grava nada, mas manda texto e por isso não
 * cabe numa query string). Todas as outras seguem sendo GET.
 */
async function chamar(caminho, parametros = {}, corpo) {

  const config = await lerConfig();

  const base = normalizarBase(config.base);

  if (!base) {
    throw new FalhaNaChamada(
      "sem-endereco",
      "Endereço do CW Reputação não configurado."
    );
  }

  const origem = padraoDeOrigem(base);

  const temPermissao = await chrome.permissions.contains({
    origins: [origem],
  });

  if (!temPermissao) {
    throw new FalhaNaChamada(
      "sem-permissao",
      `A extensão ainda não tem permissão para acessar ${base}.`,
      { base }
    );
  }

  /**
   * A sessão vai no cabeçalho, e não solta como cookie.
   *
   * O cookie é `SameSite=Lax`, e uma requisição que nasce em
   * `chrome-extension://` é de outro site aos olhos do navegador — o
   * que torna o envio automático imprevisível. Lendo e mandando
   * explicitamente, o comportamento é o mesmo em qualquer versão, e a
   * rota do servidor aceita esse cabeçalho de propósito.
   */
  const sessao = await sessaoDaPessoa(base);

  const url = new URL(base + caminho);

  for (const [chave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== null && valor !== "") {
      url.searchParams.set(chave, String(valor));
    }
  }

  /* A versão vai junto (12/11/2026): a plataforma avisa quando a extensão ficou para trás. */
  const cabecalhos = { Accept: "application/json", "X-CW-Versao": chrome.runtime.getManifest().version };

  if (sessao) {
    cabecalhos["X-CW-Sessao"] = sessao;
  }

  if (corpo !== undefined) {
    cabecalhos["Content-Type"] = "application/json";
  }

  const opcoes = {
    method: corpo === undefined ? "GET" : "POST",
    headers: cabecalhos,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  };

  /*
    No Lovable há duas portas: a do Lovable, que olha o login de lá, e a do
    CW Reputação, que olha o cw_session. O login do Lovable é um cookie da
    pessoa neste navegador, e só vai junto se a chamada disser que quer.
  */
  const noLovable = ehLovable(base);

  let r;

  try {
    r = await ler(await fetch(url.toString(), { ...opcoes, credentials: noLovable ? "include" : "omit", cache: "no-store" }));
  } catch (erro) {
    throw new FalhaNaChamada(
      "rede",
      `Sem conexão com ${base}. A internet está funcionando?`,
      { base, detalhe: String(erro?.message ?? erro) }
    );
  }

  /* A plataforma assina as respostas dela. Sem a assinatura, um 401 ou uma página é a porta do Lovable. */
  const naPorta = r.status === 401 || r.status === 403 || (r.status < 400 && !r.tipo.includes("json"));
  if (noLovable && !r.nossa && naPorta) {
    /* Barrada na porta do Lovable: tenta por uma aba da plataforma, onde a pessoa já entrou. */
    const porAba = await pelaAba(base, url.toString(), opcoes);
    if (!porAba) {
      throw new FalhaNaChamada(
        "lovable",
        "Abra o CW Reputação numa aba e entre com a sua conta do Lovable. Com ela aberta, a extensão trabalha sozinha.",
        { base }
      );
    }
    r = porAba;
  }

  if (r.status === 401) {
    throw new FalhaNaChamada(
      "sessao",
      "Sua sessão terminou. Entre no CW Reputação neste navegador.",
      { base }
    );
  }

  const ok = r.status >= 200 && r.status < 300;

  if (!ok) {
    let detalhe = "";
    try {
      const lido = JSON.parse(r.texto);
      detalhe = lido?.erro ?? lido?.error ?? "";
    } catch {
      detalhe = "";
    }

    /**
     * 404 numa rota que a extensão conhece tem **um** significado.
     *
     * Todos os caminhos daqui saem de `CAMINHOS`, e `check:fiacao`
     * confere que cada um existe no repositório. Então, se o servidor
     * responde 404 num deles, a plataforma no ar é mais antiga que esta
     * extensão: falta publicar a versão nova.
     */
    if (r.status === 404) {
      throw new FalhaNaChamada(
        "versao",
        `A plataforma em ${base} ainda não tem esta função. A extensão está na frente do que está no ar.`,
        { base, status: 404 }
      );
    }

    throw new FalhaNaChamada("http", detalhe || `A plataforma respondeu ${r.status}.`, { base, status: r.status });
  }

  /**
   * Resposta 200 que não é JSON: o endereço aponta para outra coisa, ou a
   * plataforma no ar é de uma versão anterior a esta rota. As duas se
   * resolvem nas Opções, e é isso que a mensagem precisa dizer.
   */
  try {
    if (!r.tipo.includes("json")) throw new Error("não é JSON");
    return JSON.parse(r.texto);
  } catch {
    throw new FalhaNaChamada(
      "resposta",
      `${base} respondeu uma página, e não dados. Confira o endereço nas Opções.`,
      { base, inicio: r.texto.slice(0, 120).replace(/\s+/g, " ").trim() }
    );
  }
}

/**
 * A sessão da pessoa no CW Reputação, neste navegador.
 *
 * Na prévia do Lovable o cookie é "particionado": vale para o site em que a
 * página está aberta, e a consulta comum não o enxerga (30/12/2026). Ali há
 * dois, o da aba e o do quadro dentro do lovable.dev; o da aba vem primeiro.
 */
async function sessaoDaPessoa(base) {
  try {
    const comum = await chrome.cookies.get({ url: base, name: "cw_session" });
    if (comum?.value) return comum.value;
  } catch {
    /* sem permissão para este endereço: quem chama já conferiu */
  }
  try {
    const todas = await chrome.cookies.getAll({ url: base, name: "cw_session", partitionKey: {} });
    const daqui = new URL(base).hostname;
    const daAba = todas.find((x) => {
      const site = x.partitionKey?.topLevelSite ? new URL(x.partitionKey.topLevelSite).hostname : "";
      return site !== "" && (daqui === site || daqui.endsWith(`.${site}`));
    });
    return (daAba ?? todas[0])?.value ?? null;
  } catch {
    return null;
  }
}

/** A resposta num formato só, venha da rede ou de uma aba. `nossa` diz se foi o CW Reputação que respondeu. */
async function ler(resposta) {
  return {
    status: resposta.status,
    tipo: resposta.headers.get("content-type") ?? "",
    nossa: resposta.headers.get("x-cw-reputacao") !== null,
    texto: await resposta.text(),
  };
}

/**
 * A mesma chamada, feita de dentro de uma aba da plataforma.
 *
 * Quando o navegador não manda o login do Lovable junto com o pedido da
 * extensão, a aba aberta manda: ali a pessoa já entrou. Só usa aba que já
 * está aberta, e só no endereço escolhido nas Opções.
 */
async function pelaAba(base, url, opcoes) {
  let abas = [];
  try {
    abas = await chrome.tabs.query({ url: `${base}/*` });
  } catch {
    return null;
  }
  for (const aba of abas) {
    if (aba.id === undefined || aba.discarded) continue;
    try {
      const [feito] = await chrome.scripting.executeScript({
        target: { tabId: aba.id },
        args: [url, opcoes],
        func: async (u, o) => {
          const x = await fetch(u, { ...o, credentials: "include", cache: "no-store" });
          return {
            status: x.status,
            tipo: x.headers.get("content-type") ?? "",
            nossa: x.headers.get("x-cw-reputacao") !== null,
            texto: await x.text(),
          };
        },
      });
      if (feito?.result?.nossa) return feito.result;
    } catch {
      /* aba fechando, ou ainda sem permissão: tenta a próxima */
    }
  }
  return null;
}

/* ============================================================
   MENSAGENS
============================================================ */

/**
 * Relata à plataforma o erro não tratado (21/10/2026): "veja erros, bugs".
 * O mesmo erro só uma vez por vida do service worker — o servidor soma as
 * repetições de outras sessões. Relatar nunca derruba nada.
 */
const errosRelatados = new Set();
function relatarErro({ onde, mensagem, pilha }) {
  const texto = String(mensagem ?? "").slice(0, 500);
  if (!texto) return;
  const chave = `${onde}|${texto}`;
  if (errosRelatados.has(chave) || errosRelatados.size > 50) return;
  errosRelatados.add(chave);
  chamar(CAMINHOS.erro, {}, { onde, mensagem: texto, pilha: String(pilha ?? "").slice(0, 2000), versao: chrome.runtime.getManifest().version }).catch(() => {});
}

/* No Chrome, `globalThis` é o service worker; na conferência (Node), não ouve evento nenhum. */
const escopo = typeof globalThis.addEventListener === "function" ? globalThis : null;
escopo?.addEventListener("error", (evento) => {
  relatarErro({ onde: "service-worker", mensagem: evento?.message, pilha: evento?.error?.stack });
});
escopo?.addEventListener("unhandledrejection", (evento) => {
  const motivo = evento?.reason;
  /* Falha de rede ou de sessão não é defeito da extensão: só o que é erro de código. */
  if (motivo?.codigo) return;
  relatarErro({ onde: "service-worker", mensagem: motivo?.message ?? String(motivo), pilha: motivo?.stack });
});

/** O perfil da Cardápio Web no Google. É o mesmo endereço da tela Google da plataforma. */
const PERFIL_NO_GOOGLE =
  "https://www.google.com/maps/place/?q=place_id:ChIJsWy04BRTCgcRJljoWJPHBt8";

/**
 * Trazer as avaliações do Google (30/12/2026).
 *
 * Só no clique do botão da plataforma: abre o perfil na frente da pessoa, a página é
 * lida ali mesmo (`conteudo/google-mapa.js`) e a aba volta para quem pediu. Se algo
 * não der certo, a aba do Google fica aberta, com o recado dela na tela.
 */
async function trazerDoGoogle(deOnde) {
  const aba = await chrome.tabs.create({
    url: PERFIL_NO_GOOGLE,
    ...(deOnde?.id ? { openerTabId: deOnde.id } : {}),
  });
  const falar = (m) => chrome.tabs.sendMessage(aba.id, m).catch(() => null);

  /* O Maps troca o endereço duas vezes antes de mostrar o perfil. */
  let pronto = null;
  for (let i = 0; i < 30 && !pronto?.ok; i += 1) {
    await new Promise((r) => setTimeout(r, 700));
    pronto = await falar({ tipo: "googlePronto" });
  }
  if (!pronto?.ok)
    return { ok: false, erro: "O perfil do Google não abriu a tempo. Tente de novo." };

  const lida = await falar({ tipo: "googleTrazerTodas" });
  if (!lida?.ok)
    return { ok: false, erro: lida?.erro ?? "A aba do Google fechou antes do fim da leitura." };

  /* Um instante para a pessoa ver o resultado, e volta para a plataforma. */
  await new Promise((r) => setTimeout(r, 900));
  await chrome.tabs.remove(aba.id).catch(() => undefined);
  if (deOnde?.id) await chrome.tabs.update(deOnde.id, { active: true }).catch(() => undefined);
  return { ok: true, dados: lida.dados };
}

async function tratar(mensagem, deOnde) {

  if (mensagem?.tipo === "erroDaExtensao") {
    relatarErro({ onde: String(mensagem.onde ?? "conteudo").slice(0, 80), mensagem: mensagem.mensagem, pilha: mensagem.pilha });
    return { ok: true };
  }

  if (mensagem?.tipo === "config") {
    const config = await lerConfig();
    return {
      ok: true,
      dados: { ...config, base: normalizarBase(config.base) },
    };
  }

  if (mensagem?.tipo === "sessao") {
    return { ok: true, dados: await chamar(CAMINHOS.sessao) };
  }

  if (mensagem?.tipo === "contexto") {

    const consulta = mensagem.consulta ?? {};

    const chave = JSON.stringify(consulta);

    const guardado = mensagem.forcar
      ? null
      : await doCache(chave);

    if (guardado) {
      /**
       * Velho ainda serve — e o painel decide o que fazer com isso.
       * `vencido` é o sinal para ele pedir a atualização depois de já
       * ter desenhado.
       */
      return {
        ok: true,
        dados: guardado.dados,
        doCache: true,
        vencido: guardado.vencido,
      };
    }

    const dados = await chamar(
      CAMINHOS.contexto,
      consulta
    );

    await guardar(chave, dados);

    return { ok: true, dados };
  }

  if (mensagem?.tipo === "resumo") {

    const dados = await chamar(CAMINHOS.resumo);

    await aplicarContador(dados);

    return { ok: true, dados };
  }

  /**
   * Preferência gravada pelo próprio painel — tema e largura.
   *
   * Fica aqui e não no script de conteúdo porque `chrome.storage` não
   * existe do lado de lá com a mesma garantia, e porque o popup e a
   * tela de opções precisam ler o mesmo valor.
   */
  if (mensagem?.tipo === "salvar") {
    const config = await gravarConfig(
      mensagem.parcial ?? {}
    );
    return { ok: true, dados: config };
  }

  /**
   * Cria (ou atualiza) uma reclamação a partir do que a extensão leu
   * no portal. É a única escrita da extensão, e ela é explícita: só
   * acontece quando alguém clica em "Adicionar ao Kanban".
   */
  if (mensagem?.tipo === "criarCaso") {

    const dados = await chamar(
      CAMINHOS.caso,
      {},
      mensagem.caso ?? {}
    );

    // A base mudou: o retrato guardado envelheceu na hora.
    await limparCache();

    return { ok: true, dados };
  }

  /**
   * Avança ou volta um caso uma etapa do quadro.
   *
   * A extensão manda a **direção**, não a etapa: a ordem das colunas é
   * cadastro, muda na tela de configurações, e uma extensão instalada
   * há três semanas teria uma cópia velha dela. Quem resolve é o
   * servidor.
   */
  /* O caso rápido (04/11/2026): busca e cartão, sem cache — é para atualizar agora. */
  if (mensagem?.tipo === "casoRapido") {
    const dados = await chamar(
      CAMINHOS.casoRapido,
      mensagem.protocolo ? { protocolo: mensagem.protocolo } : { q: mensagem.q ?? "" }
    );
    return { ok: true, dados };
  }

  if (mensagem?.tipo === "abrirCasoRapido") {
    await abrirCasoRapido();
    return { ok: true };
  }

  if (mensagem?.tipo === "moverCaso") {

    const dados = await chamar(CAMINHOS.mover, {}, {
      protocolo: mensagem.protocolo,
      direcao: mensagem.direcao,
      para: mensagem.para,
    });

    await limparCache();

    return { ok: true, dados };
  }

  /**
   * A fila aberta de um canal, sem depender de contato.
   *
   * Sem cache, ao contrário do contexto: esta é a lista de
   * trabalho, e uma fila de 45 segundos atrás já não descreve o que
   * está aberto agora.
   */
  /**
   * Anotação de caso ou tarefa de agenda.
   *
   * Limpa o cache porque a anotação entra na linha do tempo que o
   * painel mostra logo abaixo dela.
   */
  /**
   * Os textos aprovados, para o atalho ao lado da caixa de mensagem.
   *
   * Sem cache, e de propósito. A lista muda por duas vias que um
   * retrato guardado não veria: alguém edita um texto na Base de
   * Conhecimento, e o próprio atalho conta o uso — que é o que
   * reordena a lista. Guardar congelaria o topo justamente naquilo
   * que a ordenação existe para corrigir.
   *
   * É uma consulta por clique, não por conversa: a lista só é buscada
   * quando alguém abre o atalho.
   */
  if (mensagem?.tipo === "respostas") {

    const dados = await chamar(
      CAMINHOS.respostas,
      mensagem.consulta ?? {}
    );

    return { ok: true, dados };
  }

  /**
   * O texto foi colado na caixa: conta o uso.
   *
   * Chamada solta, sem ninguém esperando — o texto já está na tela de
   * quem clicou. Falhar aqui não pode desfazer nem atrapalhar a
   * inserção, então quem chama ignora o retorno.
   */
  /**
   * Quais reclamações desta página do portal ainda não estão aqui.
   *
   * Sem cache: a resposta muda no instante em que alguém importa uma
   * delas, e mostrar "nova" para o que já entrou faria a pessoa
   * capturar de novo. A varredura só pergunta quando o conjunto de
   * links da página muda, então o custo é baixo.
   */
  /* O cartão da reclamação aberta na área da empresa: resumo e o caso no CW. Só leitura. */
  if (mensagem?.tipo === "raCartao") {
    const dados = await chamar(CAMINHOS.raCartao, {}, mensagem.corpo ?? {});
    return { ok: true, dados };
  }

  /* As etiquetas da lista de conversas (1.84): "Reclame Aqui", "Redes sociais", "Detrator · NPS". */
  if (mensagem?.tipo === "etiquetasLista") {
    const config = await lerConfig();
    if (config.etiquetasLista === false) return { ok: true, dados: { etiquetas: {} } };
    const dados = await chamar(CAMINHOS.etiquetasLista, {}, { contatos: mensagem.contatos ?? [] });
    return { ok: true, dados };
  }

  /* Conversas sem resposta (1.108): quem espera na lista do WhatsApp, para o Meu dia. */
  if (mensagem?.tipo === "esperaWhatsapp") {
    const config = await lerConfig();
    if (config.esperaNoMeuDia === false) return { ok: true, dados: { gravados: 0 } };
    const dados = await chamar(CAMINHOS.esperaWhatsapp, {}, { conversas: Array.isArray(mensagem.conversas) ? mensagem.conversas.slice(0, 100) : [] });
    return { ok: true, dados };
  }

  /* A transcrição do áudio que a pessoa ouviu, na hora de guardar a conversa (1.82). */
  if (mensagem?.tipo === "transcrever") {
    const dados = await chamar(CAMINHOS.transcrever, {}, mensagem.corpo ?? {});
    return { ok: true, dados };
  }

  /* A fila de disparos no WhatsApp Web: ler a lista, registrar cada envio, pausar e parar. */
  if (mensagem?.tipo === "disparos") {
    const dados = await chamar(CAMINHOS.disparos, {}, { acao: mensagem.acao, itemId: mensagem.itemId, loteId: mensagem.loteId, motivo: mensagem.motivo });
    return { ok: true, dados };
  }

  /* Os selos da lista da área da empresa: quais reclamações já estão no CW. */
  if (mensagem?.tipo === "raLista") {
    const dados = await chamar(CAMINHOS.raLista, {}, { codigos: mensagem.codigos ?? [] });
    return { ok: true, dados };
  }

  if (mensagem?.tipo === "raNovas") {

    const dados = await chamar(
      CAMINHOS.raNovas,
      {},
      { codigos: mensagem.codigos ?? [] }
    );

    return { ok: true, dados };
  }

  /*
    "Enviar ao CW" pela página que está aberta (04/11/2026).

    O Isaac: "um botão para a leitura do vigia quando não é feita de forma
    automática, para ele entender e enviar para a ferramenta". O vigia lê
    o portal em segundo plano, e o Cloudflare às vezes barra; a aba que a
    pessoa abriu passa. Aqui chega o HTML dela, e o vigia faz com ele o
    mesmo que faria com o que buscou: reclamação vai para a gravação,
    desativada é marcada, lista diz o que é novo ou está atrás, e a página
    da empresa traz o painel da nota.
  */
  if (mensagem?.tipo === "vigiaPelaPagina") {
    const html = String(mensagem.html ?? "");
    const caminho = String(mensagem.caminho ?? "");
    const codigoDaUrl = (caminho.match(/_([A-Za-z0-9_-]{16})\/?$/) ?? [])[1];

    const lida = lerReclamacao(html);
    if (lida) {
      const r = await chamar(CAMINHOS.raVigia, {}, { reclamacoes: [lida] });
      return { ok: true, dados: { tipo: "reclamacao", criadas: (r?.criadas ?? []).length, completadas: (r?.completadas ?? []).length, codigo: lida.codigo } };
    }

    if (codigoDaUrl && /<title>[^<]*Reclama(?:ç|c|&ccedil;|&#231;)(?:ã|a|&atilde;|&#227;)o desativada/i.test(html.slice(0, 30000))) {
      const r = await chamar(CAMINHOS.raVigia, {}, { reclamacoes: [], desativadas: [codigoDaUrl] });
      return { ok: true, dados: { tipo: "desativada", marcadas: (r?.desativadas ?? []).length, codigo: codigoDaUrl } };
    }

    const lista = lerLista(html) ?? lerListaPelosLinks(html);
    if (lista && lista.itens.length > 0) {
      const r = await chamar(CAMINHOS.raNovas, {}, { itens: lista.itens });
      const paraAbrir = [...new Set([...(r?.novos ?? []), ...(r?.atrasadas ?? [])])];
      /* As que o vigia precisa abrir entram na fila dele: a próxima volta tenta, e a pessoa pode abrir uma a uma. */
      if (paraAbrir.length) {
        const { vigiaFila = [] } = await chrome.storage.local.get("vigiaFila");
        await chrome.storage.local.set({ vigiaFila: [...new Set([...paraAbrir, ...vigiaFila])].slice(0, 200) });
      }
      return { ok: true, dados: { tipo: "lista", lidas: lista.itens.length, novas: (r?.novos ?? []).length, atrasadas: (r?.atrasadas ?? []).length, paraAbrir: paraAbrir.slice(0, 20) } };
    }

    const paineis = lerPainel(html);
    if (paineis) {
      await chamar(CAMINHOS.raPainel, {}, { paineis });
      return { ok: true, dados: { tipo: "painel" } };
    }

    return { ok: true, dados: { tipo: "nada" } };
  }

  /*
    O telefone do NPS pelo portal da Cardápio Web (26/10/2026): o script da
    aba do portal pergunta quais estabelecimentos buscar e manda o que leu.
    O token do portal fica na aba — aqui só passa o resultado.
  */
  if (mensagem?.tipo === "npsTelefones") {
    return { ok: true, dados: await chamar(CAMINHOS.npsTelefones) };
  }

  if (mensagem?.tipo === "npsTelefonesGravar") {
    const dados = await chamar(CAMINHOS.npsTelefones, {}, { lidos: Array.isArray(mensagem.lidos) ? mensagem.lidos.slice(0, 150) : [] });
    await chrome.storage.local.set({ telefonesNps: { em: Date.now(), ...dados } });
    return { ok: true, dados };
  }

  /**
   * A leitura do portal: pelo botão ("manual") ou ao abrir a plataforma.
   *
   * **Só estas duas portas, por pedido do Isaac:** "só verifique a
   * página do Reclame Aqui da Cardápio somente quando eu abra a
   * plataforma, crie um botão de atualizar/leitura". Não há mais relógio
   * lendo o portal em segundo plano. (1.86: voltou — ver `ALARME_VIGIA_RELOGIO`.)
   *
   * Abrir a plataforma várias vezes seguidas — outra aba, um F5 — não
   * vira várias leituras: dentro do intervalo mínimo devolve a última.
   * O botão sempre lê.
   */
  /* "Atualizar agora", pela página Extensão da plataforma (13/11/2026). */
  if (mensagem?.tipo === "atualizarAgora") {
    return conferirAtualizacao({ motivo: "plataforma" });
  }

  if (mensagem?.tipo === "vigiaAgora") {

    const { estado } = await lerEstadoDoVigia();

    const idade = estado?.em ? Date.now() - estado.em : Infinity;

    const parado =
      estado && !estado.ok && String(estado.codigo ?? "").startsWith("portal");

    const vale =
      mensagem.motivo === "manual" ||
      parado ||
      idade > INTERVALO_MINIMO_MIN * 60_000;

    return {
      ok: true,
      dados: vale
        ? await vigiar(mensagem.motivo === "manual" ? "manual" : "plataforma")
        : { ...(estado ?? {}), reaproveitada: true },
    };
  }

  /**
   * O que falta a esta reclamação no quadro.
   *
   * Perguntado quando a área da empresa mostra uma reclamação: o painel
   * só oferece "Completar no quadro" se falta algo que a página tem.
   */
  if (mensagem?.tipo === "completarPergunta") {

    const config = await lerConfig();

    const dados = await chamar(CAMINHOS.completar, {
      cod: mensagem.cod,
      id: mensagem.id,
    });

    return { ok: true, dados: dados ? { ...dados, sozinho: config.completarSozinho !== false } : dados };
  }

  /** Completa, depois do clique — só o que estava vazio. */
  if (mensagem?.tipo === "completarNoQuadro") {

    const dados = await chamar(
      CAMINHOS.completar,
      {},
      mensagem.dados ?? {}
    );

    await limparCache();

    return { ok: true, dados };
  }

  if (mensagem?.tipo === "vigiaEstado") {

    const config = await lerConfig();
    const { estado } = await lerEstadoDoVigia();

    return {
      ok: true,
      dados: {
        ...(estado ?? {}),
        ligado: config.vigia !== false,
        emCurso: vigiaEmCurso !== null,
      },
    };
  }

  if (mensagem?.tipo === "usarResposta") {

    const dados = await chamar(
      CAMINHOS.respostas,
      {},
      { id: mensagem.id, protocolo: mensagem.protocolo }
    );

    return { ok: true, dados };
  }

  if (mensagem?.tipo === "anotar") {

    const dados = await chamar(
      CAMINHOS.anotar,
      {},
      mensagem.anotacao ?? {}
    );

    await limparCache();

    return { ok: true, dados };
  }

  /**
   * O caso inteiro, para ler dentro do painel.
   *
   * Sem cache: quem abre o detalhe quer o estado de agora, e a
   * própria tela move etapa e anota logo em seguida.
   */
  /**
   * Triagem: dá para responder agora, ou precisa de análise?
   *
   * Sem cache — custa uma chamada ao modelo e só acontece quando
   * alguém clica. Guardar pareceria economia, mas o caso muda
   * (ganha resposta, muda de etapa) e triagem velha é pior do que
   * triagem nenhuma.
   */
  if (mensagem?.tipo === "triagem") {

    const dados = await chamar(CAMINHOS.triagem, {}, {
      protocolo: mensagem.protocolo,
      rapido: mensagem.rapido,
    });

    return { ok: true, dados };
  }

  /**
   * Resumo do caso: o geral e o que aconteceu por último.
   *
   * Sem cache, pelo mesmo motivo da triagem — e por um a mais: a
   * segunda metade do resumo é justamente "o que mudou", e servir uma
   * cópia guardada responderia essa pergunta com o estado de antes,
   * que é a única resposta pior do que não responder.
   */
  /*
    Pergunta ao assistente sobre o cliente aberto (1.125): a resposta volta
    para o próprio painel. Sem cache — cada pergunta é uma pergunta.
  */
  /* O copiloto da tratativa (1.128): o próximo passo e o texto, lidos da conversa. */
  /* A revisão da mensagem que a pessoa escreve no WhatsApp (22/10/2026). */
  if (mensagem?.tipo === "melhorarMensagem") {
    const dados = await chamar(CAMINHOS.melhorarMensagem, {}, { texto: mensagem.texto, mensagens: mensagem.mensagens, nome: mensagem.nome, avisos: mensagem.avisos });
    return { ok: true, dados };
  }

  if (mensagem?.tipo === "copiloto") {
    const dados = await chamar(CAMINHOS.copiloto, {}, { mensagens: mensagem.mensagens, protocolos: mensagem.protocolos, nome: mensagem.nome });
    return { ok: true, dados };
  }

  /* Mexer no caso sem sair da extensão (1.127): ler o formulário e gravar. */
  if (mensagem?.tipo === "lerEdicaoDoCaso") {
    const dados = await chamar(CAMINHOS.editarCaso, { protocolo: mensagem.protocolo });
    return { ok: true, dados };
  }

  if (mensagem?.tipo === "salvarEdicaoDoCaso") {
    const dados = await chamar(CAMINHOS.editarCaso, {}, { protocolo: mensagem.protocolo, mudancas: mensagem.mudancas, antes: mensagem.antes });
    return { ok: true, dados };
  }

  if (mensagem?.tipo === "perguntarAoAssistente") {
    const dados = await chamar(
      CAMINHOS.assistente,
      {},
      {
        pergunta: mensagem.pergunta,
        protocolos: mensagem.protocolos,
        nome: mensagem.nome,
        telefone: mensagem.telefone,
        npsId: mensagem.npsId,
        mensagens: mensagem.mensagens,
        historico: mensagem.historico,
      }
    );
    return { ok: true, dados };
  }

  if (mensagem?.tipo === "resumoCaso") {

    /**
     * Tudo que o painel mandou vai junto, e não só o protocolo.
     *
     * Esta lista já esteve curta — `protocolo` e `rapido` — e o efeito
     * era mudo: a transcrição importada, o nome e o telefone do contato
     * eram lidos no painel, apareciam na tela como carregados, e o
     * worker os descartava no caminho. O servidor então montava o
     * dossiê sem eles e devolvia um resumo plausível, sem erro nenhum
     * para denunciar a perda. Campo novo daqui para frente entra aqui
     * também.
     */
    const dados = await chamar(
      CAMINHOS.resumoCaso,
      {},
      {
        protocolo: mensagem.protocolo,
        rapido: mensagem.rapido,
        transcricao: mensagem.transcricao,
        arquivoDaTranscricao:
          mensagem.arquivoDaTranscricao,
        nome: mensagem.nome,
        telefone: mensagem.telefone,
      }
    );

    return { ok: true, dados };
  }

  /**
   * A fila do Reclame Aqui, com o que falta em cada caso.
   *
   * Sem cache, e por um motivo que vale escrever: a lista existe para
   * dizer o que **ainda** não foi feito. Servir uma cópia de cinco
   * minutos atrás mostraria como pendente o caso que a pessoa acabou de
   * responder — e mandaria alguém responder de novo.
   */
  /**
   * Guarda o dossiê na ficha do caso.
   *
   * Só o dossiê — a transcrição do Crisp não vai junto, e é decisão do
   * Isaac: ela já vive no Crisp, e uma segunda cópia de conversa bruta
   * aqui é sistema duplicado. O que vale guardar é a leitura, que é o
   * trabalho.
   */
  /**
   * "Este WhatsApp é do Reclame Aqui" ou "é do NPS".
   *
   * Limpa o cache porque o número muda quem o painel encontra na
   * conversa seguinte — sem isso, a mesma conversa continuaria
   * dizendo "sem contato" pelos próximos dois minutos.
   */
  if (mensagem?.tipo === "whatsappDaFrente") {

    const dados = await chamar(
      CAMINHOS.whatsapp,
      {},
      {
        numero: mensagem.numero,
        frente: mensagem.frente,
        protocolo: mensagem.protocolo,
        npsId: mensagem.npsId,
        tambemNoEstabelecimento:
          mensagem.tambemNoEstabelecimento,
      }
    );

    await limparCache();

    return { ok: true, dados };
  }

  if (mensagem?.tipo === "salvarDossie") {

    const dados = await chamar(
      CAMINHOS.salvarDossie,
      {},
      {
        protocolo: mensagem.protocolo,
        dossie: mensagem.dossie,
      }
    );

    return { ok: true, dados };
  }

  if (mensagem?.tipo === "pendencias") {

    const dados = await chamar(
      CAMINHOS.pendencias,
      {},
      {
        resumir: mensagem.resumir === true,
        conversa: mensagem.conversa,
        rapido: mensagem.rapido,
      }
    );

    return { ok: true, dados };
  }

  if (mensagem?.tipo === "detalhe") {

    const chave = `detalhe:${mensagem.protocolo}`;

    const guardado = mensagem.forcar
      ? null
      : await doCache(chave);

    if (guardado) {
      return {
        ok: true,
        dados: guardado.dados,
        doCache: true,
        vencido: guardado.vencido,
      };
    }

    const dados = await chamar(CAMINHOS.detalhe, {
      protocolo: mensagem.protocolo,
    });

    await guardar(chave, dados);

    return { ok: true, dados };
  }

  /**
   * A agenda do dia — e o atrasado, que vem junto.
   *
   * `escopo` é da aba de Atividades: vazio traz o que está vencendo
   * (hoje e atrasado), "proximos" o que vem pela frente, "concluidas" o
   * que já foi fechado. Sem cache: é lista de trabalho, e uma agenda de
   * um minuto atrás pode ter uma tarefa a menos.
   */
  if (mensagem?.tipo === "agenda") {

    const dados = await chamar(CAMINHOS.agenda, {
      escopo: mensagem.escopo,
    });

    return { ok: true, dados };
  }

  if (mensagem?.tipo === "concluirTarefa") {

    const dados = await chamar(CAMINHOS.agenda, {}, {
      id: mensagem.id,
      concluida: mensagem.concluida,
      /* Adiar para o próximo dia útil (04/11/2026). */
      ...(mensagem.adiar ? { adiar: mensagem.adiar } : {}),
    });

    await limparCache();

    return { ok: true, dados };
  }

  if (mensagem?.tipo === "fila") {

    const dados = await chamar(CAMINHOS.fila, {
      canal: mensagem.canal,
      etapa: mensagem.etapa,
      segmento: mensagem.segmento,
      recorte: mensagem.recorte,
    });

    return { ok: true, dados };
  }

  /**
   * Registra a tratativa de NPS — uma tentativa de contato ou o
   * pós-contato (régua de humor e "resolveu ou não").
   *
   * Limpa o cache pelo mesmo motivo de `criarCaso`: o retrato guardado
   * ainda diz "0 tentativas" e "ainda não registrado", e é exatamente
   * isso que o painel vai redesenhar em seguida.
   */
  if (mensagem?.tipo === "registrarNps") {

    const dados = await chamar(
      CAMINHOS.nps,
      {},
      mensagem.registro ?? {}
    );

    await limparCache();

    return { ok: true, dados };
  }

  /**
   * Resumo da conversa.
   *
   * É a única mensagem que carrega texto de conversa, e ela só existe
   * porque alguém clicou em "Resumir" — o painel nunca manda isso
   * sozinho. Sem cache: um resumo de dez minutos atrás descreve outra
   * conversa.
   */
  /* Os avisos que só a conversa dá: humor e reclamação colada. Leitura, sem gravar. */
  if (mensagem?.tipo === "sinaisDaConversa") {

    const dados = await chamar(
      CAMINHOS.sinais,
      {},
      {
        mensagens: mensagem.mensagens ?? [],
        protocolo: mensagem.protocolo,
        npsId: mensagem.npsId,
        telefone: mensagem.telefone,
        nome: mensagem.nome,
        /* Casos abertos e reclamações do contato: pesam no "o que fazer agora" (Fase 28). */
        historico: mensagem.historico,
      }
    );

    return { ok: true, dados };
  }

  /* Quem é este contato: candidatos pelo nome, quando o telefone não achou. Leitura. */
  if (mensagem?.tipo === "quemE") {
    const p = mensagem.pistas ?? {};
    const dados = await chamar(CAMINHOS.quemE, {
      nome: mensagem.nome ?? "",
      documentos: (p.documentos ?? []).join(","),
      emails: (p.emails ?? []).join(","),
      slugs: (p.slugs ?? []).join(","),
    });
    return { ok: true, dados };
  }

  /* Medir o termômetro do cliente agora (09/10/2026). Escrita, sem cache. */
  if (mensagem?.tipo === "medirTermometro") {
    const dados = await chamar(CAMINHOS.termometro, {}, { protocolo: mensagem.protocolo, npsId: mensagem.npsId });
    return { ok: true, dados };
  }

  /* "É este" (ou desfazer): liga o número da conversa à ficha. Escrita, sem cache. */
  if (mensagem?.tipo === "vincularContato") {
    const dados = await chamar(CAMINHOS.vincularContato, {}, mensagem.corpo ?? {});
    return { ok: true, dados };
  }

  /* O clique em Completar: grava no caso o que a conversa trouxe. Escrita, sem cache. */
  if (mensagem?.tipo === "completarPelaConversa") {

    const dados = await chamar(
      CAMINHOS.completarPelaConversa,
      {},
      mensagem.corpo ?? {}
    );

    return { ok: true, dados };
  }

  /**
   * A resposta sugerida que a pessoa editou antes de copiar (Fase 28):
   * é o jeito dela escrever, que o próximo rascunho segue.
   */
  /* "Acertou" ou "Errou" num texto da IA (30/12/2026): a correção ensina na hora. */
  if (mensagem?.tipo === "opiniaoDaIa") {
    return { ok: true, dados: await chamar(CAMINHOS.aprenderResposta, {}, { opiniao: mensagem.opiniao }) };
  }

  if (mensagem?.tipo === "aprenderResposta") {
    const dados = await chamar(CAMINHOS.aprenderResposta, {}, {
      tom: mensagem.tom,
      original: mensagem.original,
      editada: mensagem.editada,
    });
    return { ok: true, dados };
  }

  /** A condição dada na conversa vira custo em Impacto — só no clique (Fase 28). */
  if (mensagem?.tipo === "registrarImpacto") {
    const dados = await chamar(CAMINHOS.impacto, {}, {
      protocolo: mensagem.protocolo,
      cliente: mensagem.cliente,
      descricao: mensagem.descricao,
      trecho: mensagem.trecho,
      valorCents: mensagem.valorCents,
    });
    return { ok: true, dados };
  }

  if (mensagem?.tipo === "resumirConversa") {

    const dados = await chamar(
      CAMINHOS.conversa,
      {},
      mensagem.conversa ?? {}
    );

    return { ok: true, dados };
  }

  /**
   * "Guardar a conversa" — só depois de a pessoa confirmar no painel.
   *
   * Leva as mensagens visíveis, cada uma com o id do WhatsApp; o
   * servidor acrescenta só as que ainda não tinha. Sem cache: é escrita.
   */
  if (mensagem?.tipo === "guardarConversa") {

    const dados = await chamar(
      CAMINHOS.guardarConversa,
      {},
      mensagem.corpo ?? {}
    );

    return { ok: true, dados };
  }

  /**
   * Os passos do documento, registrados do painel (Fase 8.2).
   *
   * É escrita: sem cache. O painel recarrega o detalhe com a resposta,
   * para o relógio e a trilha virem do servidor e não de uma conta
   * feita dentro da extensão.
   */
  if (mensagem?.tipo === "tratativa") {

    const dados = await chamar(
      CAMINHOS.tratativa,
      {},
      mensagem.corpo ?? {}
    );

    return { ok: true, dados };
  }

  /**
   * A conferência da resposta pública, antes de publicar (Fase 8.3).
   *
   * Manda o texto que está sendo escrito para a própria aplicação, que
   * é onde moram as regras de dado pessoal e de texto repetido. Nada é
   * gravado, e a chamada só acontece quando a pessoa para de digitar.
   */
  if (mensagem?.tipo === "conferirResposta") {

    const dados = await chamar(
      CAMINHOS.conferirResposta,
      {},
      mensagem.corpo ?? {}
    );

    return { ok: true, dados };
  }

  /**
   * Registrar a avaliação lida do Perfil da Empresa (Fase 8.1).
   *
   * É escrita: sem cache. A classificação, a marca de repetição e o
   * casamento com o promotor do NPS são feitos pela aplicação, no
   * mesmo serviço que a tela de Avaliações usa — a extensão só leva
   * os quatro campos do cartão.
   */
  if (mensagem?.tipo === "trazerDoGoogle") return trazerDoGoogle(deOnde);
  /* A leitura em curso avisa que está viva: o service worker dorme depois de 30 s parado. */
  if (mensagem?.tipo === "googleAndando") return { ok: true };

  if (mensagem?.tipo === "registrarAvaliacaoGoogle") {

    const dados = await chamar(
      CAMINHOS.googleAvaliacao,
      {},
      mensagem.corpo ?? {}
    );

    return { ok: true, dados };
  }

  /**
   * Captura das Redes: a planilha aberta e a mensagem do Slack.
   *
   * Prévia e gravação passam pelo mesmo caminho; quem decide gravar é o
   * clique no painel — abrir a planilha ou o canal só pede a prévia.
   */
  if (mensagem?.tipo === "capturaRedes") {
    const dados = await chamar(CAMINHOS.capturaRedes, {}, mensagem.corpo ?? {});
    return { ok: true, dados };
  }

  /*
    A IA do dia (08/10/2026): as mensagens do Slack para quem está logado
    (conversa direta ou menção) viram lembrete na agenda — o servidor
    decide o que pede ação. Nada é respondido no Slack.
  */
  if (mensagem?.tipo === "slackAvisos") {
    const dados = await chamar(CAMINHOS.slackAvisos, {}, mensagem.corpo ?? {});
    return { ok: true, dados };
  }

  /* Abre uma tela da plataforma pelo caminho, no endereço configurado. */
  if (mensagem?.tipo === "abrirNaPlataforma") {
    const config = await lerConfig();
    const base = normalizarBase(config.base);
    if (!base) return { ok: false, erro: "Endereço do CW Reputação não configurado." };
    const caminho = String(mensagem.caminho ?? "/").startsWith("/") ? String(mensagem.caminho ?? "/") : "/";
    await chrome.tabs.create({ url: `${base}${caminho}` });
    return { ok: true };
  }

  if (mensagem?.tipo === "abrir") {
    /*
      Só http(s) (out/2026). O endereço vem de dado do servidor e, em alguns
      botões, de texto lido da página — e `data:` ou `javascript:` numa aba
      nova é exatamente o que não se abre às cegas. O popup já filtrava;
      o painel passava direto.
    */
    const url = String(mensagem.url ?? "");
    if (!/^https?:\/\//i.test(url)) {
      return { ok: false, erro: "Endereço que a extensão não abre." };
    }
    await chrome.tabs.create({ url });
    return { ok: true };
  }

  if (mensagem?.tipo === "opcoes") {
    await chrome.runtime.openOptionsPage();
    return { ok: true };
  }

  return {
    ok: false,
    erro: "Mensagem desconhecida.",
    codigo: "desconhecida",
  };
}

chrome.runtime.onMessage.addListener(
  (mensagem, remetente, responder) => {

    tratar(mensagem, remetente?.tab)
      .then(responder)
      .catch((erro) =>
        responder({
          ok: false,
          codigo: erro?.codigo ?? "erro",
          erro: erro?.message ?? String(erro),
          base: erro?.base,
        })
      );

    // true mantém o canal aberto até a promessa resolver.
    return true;
  }
);

/* ============================================================
   CONTADOR NO ÍCONE
============================================================ */

/**
 * Pendências no ícone.
 *
 * Só os alertas graves entram na conta: um número que sobe com aviso
 * informativo vira ruído e some da atenção em dois dias.
 */
async function aplicarContador(resumo) {

  const config = await lerConfig();

  if (!config.contador) {
    await chrome.action.setBadgeText({ text: "" });
    return;
  }

  const graves = (resumo?.alertas ?? []).filter(
    (item) => item.tom === "danger"
  );

  const total = graves.reduce(
    (soma, item) => soma + (item.quantidade ?? 1),
    0
  );

  await chrome.action.setBadgeBackgroundColor({
    color: "#DC2626",
  });

  await chrome.action.setBadgeText({
    text: total > 0 ? String(Math.min(total, 99)) : "",
  });

  await chrome.action.setTitle({
    title:
      graves.length > 0
        ? `CW Reputação — ${graves[0].titulo}`
        : "CW Reputação",
  });

  await avisar(resumo, graves, config);
}

/**
 * Aviso de área de trabalho, no máximo um por dia.
 *
 * É a versão possível do "resumo diário" da Peça B enquanto o cron não
 * existe — e é honestamente menos do que ela: só dispara com o
 * navegador aberto.
 */
async function avisar(resumo, graves, config) {

  if (!config.aviso || graves.length === 0) return;

  const agora = new Date();

  /*
    A hora e o dia de Brasília, e não os do relógio do computador nem o
    UTC: `toISOString()` virava o dia às 21h, e o aviso "uma vez por
    dia" podia sair duas vezes na mesma noite.
  */
  const hora = Number(
    agora.toLocaleString("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: "America/Sao_Paulo",
    })
  );

  if (hora < 8) return;

  const hoje = agora.toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });

  const { ultimoAviso } = await chrome.storage.local.get(
    "ultimoAviso"
  );

  if (ultimoAviso === hoje) return;

  await chrome.storage.local.set({ ultimoAviso: hoje });

  const resto =
    graves.length > 1
      ? `\n+ ${graves.length - 1} ${Number(graves.length - 1) === 1 ? "outro" : "outros"} ${Number(graves.length - 1) === 1 ? "alerta" : "alertas"}.`
      : "";

  chrome.notifications.create(`cw-${hoje}`, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icones/icone-128.png"),
    title: `CW Reputação — nota ${
      resumo?.reputacao?.indisponivel
        ? "indisponível"
        : resumo?.reputacao?.nota
    }`,
    message: `${graves[0].titulo}\n${graves[0].detalhe}${resto}`,
    priority: 1,
  });
}

/* ============================================================
   COBRANÇA DAS ETAPAS DO FLUXO
============================================================ */

const ALARME_LEMBRETE = "cw-lembretes";

/**
 * De quanto em quanto tempo o alarme acorda.
 *
 * Cinco minutos, e não dez: o intervalo de verdade é o da etapa, e
 * acordar na metade dele garante que uma cobrança de dez minutos saia
 * aos dez, não aos vinte. Quando não há nada parado, o ciclo é uma
 * requisição e nada mais.
 */
const CICLO_LEMBRETE_MIN = 5;

/**
 * Agrupa por etapa, e não por caso.
 *
 * Oito casos parados virariam oito notificações a cada dez minutos —
 * que é o caminho mais curto para alguém desligar o aviso e perder os
 * oito. Uma por etapa diz o mesmo e continua sendo lida na terceira
 * semana.
 */
async function cobrarEtapas() {

  const config = await lerConfig();

  if (!config.lembretes) return;

  let dados;

  try {
    dados = await chamar(CAMINHOS.lembretes);
  } catch {
    // Sem sessão ou fora do ar: a cobrança não é o lugar de reclamar.
    return;
  }

  const guardado = await chrome.storage.local.get(
    "cobrancas"
  );

  const ultima = guardado.cobrancas ?? {};
  const agora = Date.now();
  const proximas = {};

  for (const etapa of dados?.etapas ?? []) {

    if (!etapa.parados) continue;

    const intervalo =
      Math.max(Number(etapa.minutos) || 10, 1) * 60000;

    const quando = ultima[etapa.nome] ?? 0;

    // Ainda não deu a hora desta etapa: mantém o relógio como está.
    if (agora - quando < intervalo) {
      proximas[etapa.nome] = quando;
      continue;
    }

    proximas[etapa.nome] = agora;

    const daEtapa = (dados.casos ?? []).filter(
      (caso) => caso.status === etapa.nome
    );

    const primeiro = daEtapa[0];

    chrome.notifications.create(
      `cw-etapa-${etapa.nome}-${agora}`,
      {
        type: "basic",
        iconUrl: chrome.runtime.getURL(
          "icones/icone-128.png"
        ),
        title: `${etapa.parados} ${Number(etapa.parados) === 1 ? "caso" : "casos"} em "${etapa.nome}"`,
        message: primeiro
          ? `${primeiro.cliente} — ${primeiro.titulo}`.slice(
              0,
              160
            )
          : "Casos parados nesta etapa.",
        contextMessage: `Cobrando a cada ${etapa.minutos} min até sair da etapa`,
        priority: 1,
      }
    );
  }

  /**
   * Etapa que esvaziou perde o relógio.
   *
   * Sem isto, um caso que volta para a etapa três dias depois seria
   * cobrado no mesmo instante, porque o intervalo já teria "vencido"
   * há muito tempo.
   */
  await chrome.storage.local.set({ cobrancas: proximas });
}

/* ============================================================
   PRAZO ESTOURANDO AVISA (1.80)
============================================================ */

/**
 * Um aviso por caso a cada mudança: quando o prazo entra em atenção
 * (vence hoje ou falta um quarto) e quando estoura. Os casos da pessoa e
 * os sem responsável — o dos colegas não é barulho dela. Três ou mais de
 * uma vez viram uma notificação só. Das 8h às 20h de Brasília: fora do
 * expediente, o aviso só acordaria alguém.
 */
async function avisarPrazos() {
  const config = await lerConfig();
  if (config.prazos === false) return;

  if (!dentroDoHorario(horaDeBrasilia())) return;

  let dados;
  try {
    dados = await chamar(CAMINHOS.prazos);
  } catch {
    return;
  }

  const { prazosAvisados = {}, avisosDePrazo = {} } = await chrome.storage.local.get(["prazosAvisados", "avisosDePrazo"]);
  const decisao = decidirAvisosDePrazo({ casos: dados?.casos ?? [], avisados: prazosAvisados });
  const agora = decisao.estado;
  const links = { ...avisosDePrazo };

  const icone = chrome.runtime.getURL("icones/icone-128.png");
  if (decisao.individuais.length) {
    for (const c of decisao.individuais) {
      const id = `cw-prazo-${c.protocolo}-${c.situacao}`;
      links[id] = c.url;
      chrome.notifications.create(id, {
        type: "basic",
        iconUrl: icone,
        title: c.situacao === "estourado" ? `Prazo estourado · ${c.protocolo}` : `Prazo vence logo · ${c.protocolo}`,
        message: `${c.cliente} — ${c.rotulo}`.slice(0, 180),
        contextMessage: c.prioridade ? `${c.prioridade}${c.meu ? " · seu caso" : " · sem responsável"}` : undefined,
        priority: c.situacao === "estourado" ? 2 : 1,
      });
    }
  } else if (decisao.grupo) {
    const novos = decisao.grupo;
    const id = `cw-prazo-grupo-${Date.now()}`;
    links[id] = dados?.quadro;
    const estourados = novos.filter((c) => c.situacao === "estourado").length;
    chrome.notifications.create(id, {
      type: "basic",
      iconUrl: icone,
      title: `${novos.length} prazos pedindo atenção`,
      message: `${estourados ? `${estourados} ${Number(estourados) === 1 ? "estourado" : "estourados"}. ` : ""}${novos.slice(0, 3).map((c) => c.protocolo).join(", ")}${novos.length > 3 ? "…" : ""}`,
      priority: estourados ? 2 : 1,
    });
  }

  /* Os links das notificações: guardados para o clique abrir o caso certo; os antigos saem. */
  const ids = Object.keys(links).slice(-50);
  await chrome.storage.local.set({ prazosAvisados: agora, avisosDePrazo: Object.fromEntries(ids.map((k) => [k, links[k]])) });
}

/* ============================================================
   IA DO DIA PELO RELÓGIO (04/11/2026)
============================================================ */

/**
 * A IA do dia roda também com a plataforma fechada.
 *
 * Ela só rodava pelo `VigiaDaIaDoDia` da plataforma — e, com a plataforma
 * fechada a maior parte do dia, caiu de 50–75 ações por dia para 6–15. A
 * extensão já acorda a cada 30 minutos para o vigia; na mesma hora pede a
 * rodada. O que ela fez aparece num aviso só (nunca um por ação), e só o
 * que ainda não foi avisado; o desfazer continua na plataforma.
 */
async function rodarIaPeloRelogio() {
  const config = await lerConfig();
  if (config.iaDoDia === false) return;
  let dados;
  try {
    dados = await chamar(CAMINHOS.iaDoDia, {}, {});
  } catch {
    return;
  }
  const novas = Array.isArray(dados?.novas) ? dados.novas : [];
  if (!novas.length || !dentroDoHorario(horaDeBrasilia())) return;

  const { iaAvisadas = [] } = await chrome.storage.local.get("iaAvisadas");
  const ja = new Set(iaAvisadas);
  const ineditas = novas.filter((a) => !ja.has(a.id));
  if (!ineditas.length) return;

  const criadas = ineditas.filter((a) => a.tipo === "lembrete").length;
  const feitas = ineditas.filter((a) => a.tipo === "feito").length;
  const outras = ineditas.length - criadas - feitas;
  const partes = [
    criadas ? `${criadas} ${criadas === 1 ? "atividade criada" : "atividades criadas"}` : "",
    feitas ? `${feitas} ${feitas === 1 ? "concluída" : "concluídas"}` : "",
    outras ? `${outras} ${outras === 1 ? "anotação" : "anotações"}` : "",
  ].filter(Boolean);

  chrome.notifications.create(`cw-ia-${Date.now()}`, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icones/icone-128.png"),
    title: "A IA do dia adiantou o seu trabalho",
    message: ineditas.length === 1 ? String(ineditas[0].titulo ?? "").slice(0, 180) : partes.join(" · "),
    contextMessage: "Abra o Meu dia para conferir ou desfazer",
    priority: 0,
  });
  await chrome.storage.local.set({ iaAvisadas: [...iaAvisadas, ...ineditas.map((a) => a.id)].slice(-200) });
}

/* ============================================================
   VIGIA DO RECLAME AQUI
============================================================ */

/**
 * Confere a lista pública da Cardápio Web no Reclame Aqui e põe no
 * quadro o que ainda não está lá.
 *
 * **O pedido.** "Queria que você ficasse verificando na página da
 * Cardápio Web no Reclame Aqui para adicionar as reclamações." O
 * servidor não consegue: o Cloudflare do portal barra quem não é
 * navegador. O Chrome de quem está logado passa — medido em
 * 11/09/2026, a mesma página que o servidor recebe como "Just a
 * moment…" chega aqui inteira, em 60 ms.
 *
 * **O que uma volta faz:**
 *
 * 1. pergunta ao servidor se pode gravar e quais reclamações estão sem
 *    texto (`GET /ra-vigia`);
 * 2. lê a lista do portal, página a página, até achar uma reclamação
 *    conhecida — e pergunta ao servidor quais são novas e quais o
 *    portal já passou à frente (respondida lá, avaliada lá);
 * 3. abre a página de cada uma dessas, até doze por volta;
 * 4. manda o que leu (`POST /ra-vigia`). O servidor decide o que
 *    grava: nova entra inteira, existente só recebe o que o portal é
 *    dono, e nada é sobrescrito.
 *
 * Uma vez por dia a lista vai mais fundo — trinta páginas —, porque o
 * consumidor avalia semanas depois, e a reclamação avaliada já saiu da
 * primeira página há muito tempo.
 *
 * **Quando:** ao abrir a plataforma (pela ponte, `conteudo/ponte.js`) e
 * no botão "Ler o Reclame Aqui" da barra do quadro ou "Conferir agora"
 * do popup. Não há leitura em segundo plano — a 0.46.0 tinha um relógio
 * de quinze minutos, e o Isaac pediu que fosse só ao abrir.
 *
 * **O que ele não faz:** atravessar a verificação do Cloudflare. Se o
 * portal pedir, a volta para, a plataforma e o popup dizem o que
 * aconteceu, e abrir o portal numa aba resolve.
 */

/**
 * O alarme de quinze minutos da 0.46.0, que saiu.
 *
 * O nome fica para ser **apagado**: alarme de extensão sobrevive à
 * atualização, e quem instalou a 0.46.0 continuaria lendo o portal de
 * quinze em quinze minutos sem ninguém pedir.
 */
const ALARME_VIGIA_ANTIGO = "cw-vigia-ra";

/**
 * O relógio do vigia (1.86), de volta — e por pedido do Isaac: "toda
 * atualização de casos no Reclame Aqui é para ser feita automaticamente".
 * Com o Chrome aberto, a lista do portal é lida sozinha a cada meia hora;
 * resposta, avaliação e réplica chegam ao quadro sem abrir a plataforma.
 * Se o portal pedir verificação de navegador, a volta para e espera —
 * nada de contornar o Cloudflare.
 */
const ALARME_VIGIA_RELOGIO = "cw-vigia-relogio";
const RELOGIO_DO_VIGIA_MIN = 30;

async function vigiarPeloRelogio() {
  const config = await lerConfig();
  if (config.vigia === false) return;
  const { estado } = await lerEstadoDoVigia();
  if (estado?.codigo === "portal-desafio" && Date.now() - (estado.em ?? 0) < 2 * 60 * 60_000) return;
  const idade = estado?.em ? Date.now() - estado.em : Infinity;
  if (idade < (RELOGIO_DO_VIGIA_MIN - 5) * 60_000) return;
  await vigiar("relogio");
}

/**
 * Abrir a plataforma de novo dentro deste intervalo reaproveita a
 * última leitura. Dez minutos cobrem o F5 e a segunda aba sem esconder
 * uma reclamação que chegou de manhã de quem abre à tarde.
 */
const INTERVALO_MINIMO_MIN = 10;

/** Páginas da lista numa volta comum; cada uma traz cinco. */
const PAGINAS_POR_VOLTA = 4;

/** Páginas na volta funda, uma vez por dia. */
const PAGINAS_NA_FUNDA = 30;

/** Páginas de reclamação abertas por volta; o resto espera na fila. */
const ABERTAS_POR_VOLTA = 12;

/**
 * Lugares a mais por volta só para as que esperam avaliação (22/10/2026).
 * A lista do portal atrasa o "avaliada" (a RA-50JT ficou dois dias como não
 * avaliada na lista), então quem diz se o consumidor avaliou é a página da
 * reclamação. As quentes — contato ou pedido de avaliação recente — são
 * reabertas de hora em hora; as outras, a cada seis horas, em rodízio.
 */
const AGUARDANDO_POR_VOLTA = 8;
const RECONFERIR_QUENTE_MS = 60 * 60_000;

/**
 * Reclamação respondida e sem avaliação é reaberta a cada seis horas
 * (20/10/2026). A lista não diz se o consumidor fez réplica: sem reabrir,
 * a réplica numa reclamação já respondida nunca chegava ao quadro — "tem
 * vez que a reclamação não atualiza na ferramenta".
 */
const RECONFERIR_A_CADA_MS = 6 * 60 * 60_000;

/**
 * Pendente que o portal não completou espera um dia para ser tentada
 * de novo — senão uma reclamação que saiu do ar ocuparia um lugar da
 * volta para sempre.
 */
const ESPERA_DA_PENDENTE_MS = 24 * 60 * 60_000;

/** Uma volta por vez: o alarme e o "Conferir agora" não correm juntos. */
let vigiaEmCurso = null;

function esperar(ms) {
  return new Promise((resolver) => setTimeout(resolver, ms));
}

async function doPortal(url) {

  let resposta;

  try {
    resposta = await fetch(url, {
      credentials: "include",
      cache: "no-store",
    });
  } catch (erro) {
    throw new FalhaNaChamada(
      "portal-rede",
      "Não foi possível abrir o Reclame Aqui — a internet caiu, ou o portal está fora do ar.",
      { detalhe: String(erro?.message ?? erro) }
    );
  }

  const html = await resposta.text();

  if (ehDesafio(resposta.status, html)) {
    throw new FalhaNaChamada(
      "portal-desafio",
      "O Reclame Aqui pediu a verificação de navegador. Abra o portal numa aba — a próxima volta do vigia segue sozinha."
    );
  }

  if (!resposta.ok) {
    throw new FalhaNaChamada(
      "portal-http",
      `O Reclame Aqui respondeu ${resposta.status}.`,
      { status: resposta.status }
    );
  }

  return html;
}

async function lerEstadoDoVigia() {

  const guardado = await chrome.storage.local.get([
    "vigia",
    "vigiaFila",
    "vigiaTentadas",
    "vigiaFunda",
    "vigiaConferidas",
  ]);

  return {
    estado: guardado.vigia ?? null,
    fila: Array.isArray(guardado.vigiaFila) ? guardado.vigiaFila : [],
    tentadas: guardado.vigiaTentadas ?? {},
    funda: guardado.vigiaFunda ?? "",
    conferidas: guardado.vigiaConferidas ?? {},
  };
}

async function salvarVigia(estado, extra = {}) {
  await chrome.storage.local.set({ vigia: estado, ...extra });
  return estado;
}

function vigiar(motivo) {

  if (!vigiaEmCurso) {
    vigiaEmCurso = umaVolta(motivo).finally(() => {
      vigiaEmCurso = null;
    });
  }

  return vigiaEmCurso;
}

/** Uma notificação por dia quando o vigia teve de ler pela reserva. */
async function avisarLeituraDeReserva(hoje) {
  const { vigiaReservaAvisada } = await chrome.storage.local.get("vigiaReservaAvisada");
  if (vigiaReservaAvisada === hoje) return;
  await chrome.storage.local.set({ vigiaReservaAvisada: hoje });
  chrome.notifications.create(`cw-vigia-reserva-${Date.now()}`, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icones/icone-128.png"),
    title: "O Reclame Aqui mudou a página da lista",
    message: "A extensão segue trazendo as reclamações novas pela leitura de reserva, mas sem o status da lista. Vale ajustar o leitor (extensao/comum/portal-ra.js).",
    priority: 2,
  });
}

function falhaDoVigia(erro, agora, fila) {
  return {
    em: agora,
    ok: false,
    codigo: erro?.codigo ?? "erro",
    erro: erro?.message ?? String(erro),
    naFila: fila.length,
  };
}

async function umaVolta(motivo) {

  const config = await lerConfig();

  const {
    estado: anterior,
    fila: guardada,
    tentadas,
    funda,
    conferidas,
  } = await lerEstadoDoVigia();

  /* Desligado nas opções: o alarme segue vivo, a volta não sai. */
  if (config.vigia === false && motivo !== "manual") {
    return anterior;
  }

  const agora = Date.now();

  let plano;

  try {
    plano = await chamar(CAMINHOS.raVigia);
  } catch (erro) {
    return salvarVigia(falhaDoVigia(erro, agora, guardada));
  }

  if (!plano?.podeGravar) {
    return salvarVigia({
      em: agora,
      ok: false,
      codigo: "leitura",
      erro: "Seu acesso é somente leitura — o vigia só grava com acesso de agente.",
      naFila: 0,
    });
  }

  /* O dia de Brasília, e não o UTC: depois das 21h o UTC já é amanhã. */
  const hoje = new Date(agora).toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });

  const fundaHoje = funda !== hoje;

  const novas = [];
  const atrasadas = [];
  const emAndamento = [];
  let total = null;
  let htmlDaCasa = null;

  try {

    const paginas = fundaHoje ? PAGINAS_NA_FUNDA : PAGINAS_POR_VOLTA;

    for (let pagina = 1; pagina <= paginas; pagina += 1) {

      const html = await doPortal(enderecoDaLista(pagina));
      let lista = lerLista(html);

      /*
        A lista mudou de formato (1.100): a leitura de reserva pelos links
        segue trazendo a reclamação nova, e a pessoa é avisada uma vez por
        dia — para ajustar o leitor antes que a reserva também quebre.
      */
      if (!lista) {
        lista = lerListaPelosLinks(html);
        if (lista) await avisarLeituraDeReserva(hoje);
      }

      /* A primeira página traz o painel oficial: vai junto, sem outra ida ao portal. */
      if (pagina === 1) {
        htmlDaCasa = html;
        const painel = lerPainel(html);
        if (painel?.length) {
          chamar(CAMINHOS.raPainel, {}, { paineis: painel }).catch(() => {});
        }
      }

      if (!lista) {
        throw new FalhaNaChamada(
          "portal-formato",
          "A lista do Reclame Aqui mudou de formato e o vigia não a reconhece mais. Nada foi gravado."
        );
      }

      total ??= lista.total;

      if (lista.itens.length === 0) break;

      const resposta = await chamar(
        CAMINHOS.raNovas,
        {},
        { itens: lista.itens }
      );

      novas.push(...(resposta?.novos ?? []));
      atrasadas.push(...(resposta?.atrasadas ?? []));
      emAndamento.push(...(resposta?.emAndamento ?? []));

      /*
        A volta comum lê as primeiras páginas inteiras (20/10/2026). Antes
        parava na primeira reclamação conhecida — e a réplica ou a
        avaliação de uma reclamação da segunda página só chegava na volta
        funda, uma vez por dia.
      */

      await esperar(300);
    }
  } catch (erro) {
    return salvarVigia(falhaDoVigia(erro, agora, guardada));
  }

  const pedidas = (plano.pendentes ?? []).filter(
    (codigo) => agora - (tentadas[codigo] ?? 0) > ESPERA_DA_PENDENTE_MS
  );

  /* As que esperam avaliação, quentes (1 h) e frias (6 h) — ver `AGUARDANDO_POR_VOLTA`. */
  const quentes = new Set(plano.aguardando?.quentes ?? []);
  const venceu = (codigo) =>
    agora - (conferidas[codigo] ?? 0) > (quentes.has(codigo) ? RECONFERIR_QUENTE_MS : RECONFERIR_A_CADA_MS);

  /* As em andamento que não são reabertas há um tempo — atrás da réplica e da avaliação. */
  const aReconferir = emAndamento.filter(venceu);

  /* Novas primeiro: é a que tem prazo correndo. */
  const fila = [
    ...new Set([...novas, ...atrasadas, ...guardada, ...pedidas, ...aReconferir]),
  ];

  const agoraAbrir = fila.slice(0, ABERTAS_POR_VOLTA);

  /* O rodízio: as quentes antes, e entre iguais a conferida há mais tempo. */
  const jaNaVolta = new Set(agoraAbrir);
  const rodizio = [...new Set([...(plano.aguardando?.quentes ?? []), ...(plano.aguardando?.frias ?? [])])]
    .filter((codigo) => !jaNaVolta.has(codigo) && venceu(codigo))
    .sort((a, b) => Number(quentes.has(b)) - Number(quentes.has(a)) || (conferidas[a] ?? 0) - (conferidas[b] ?? 0))
    .slice(0, AGUARDANDO_POR_VOLTA);
  agoraAbrir.push(...rodizio);

  const lidas = [];
  const abertas = new Set();
  /* "Reclamação desativada" no portal (03/11/2026): não conta na nota, e o servidor tira das filas. */
  const desativadas = [];

  for (const codigo of agoraAbrir) {

    try {
      const html = await doPortal(enderecoDaReclamacao(codigo));
      const lida = lerReclamacao(html);

      abertas.add(codigo);

      if (lida) lidas.push(lida);
      else if (/<title>[^<]*Reclama(?:ç|c|&ccedil;|&#231;)(?:ã|a|&atilde;|&#227;)o desativada/i.test(String(html ?? "").slice(0, 30000))) desativadas.push(codigo);
    } catch (erro) {
      /* A verificação vale para a volta inteira: para aqui. */
      if (erro?.codigo === "portal-desafio") break;
      abertas.add(codigo);
    }

    await esperar(400);
  }

  let resultado = { criadas: [], completadas: [], inalteradas: 0 };

  if (lidas.length > 0 || desativadas.length > 0) {
    try {
      resultado = await chamar(
        CAMINHOS.raVigia,
        {},
        { reclamacoes: lidas, desativadas }
      );
    } catch (erro) {
      /* Não gravou: a fila fica inteira para a próxima volta. */
      return salvarVigia(falhaDoVigia(erro, agora, fila), {
        vigiaFila: fila.filter((c) => !pedidas.includes(c)).slice(0, 200),
      });
    }
  }

  /* Pendente tentada espera um dia; tentativa com mais de um dia é esquecida. */
  const tentadasAgora = Object.fromEntries(
    Object.entries(tentadas).filter(
      ([, quando]) => agora - quando < ESPERA_DA_PENDENTE_MS
    )
  );

  for (const codigo of abertas) {
    if (pedidas.includes(codigo)) tentadasAgora[codigo] = agora;
  }

  /* As reabertas guardam a hora; as que não aparecem há uma semana são esquecidas. */
  const conferidasAgora = Object.fromEntries(
    Object.entries(conferidas).filter(([, quando]) => agora - quando < 7 * 24 * 60 * 60_000)
  );
  for (const codigo of abertas) conferidasAgora[codigo] = agora;

  /*
    O que ficou para depois. As pendentes não entram: o servidor as
    devolve na próxima volta, e guardá-las aqui as faria furar a espera
    de um dia.
  */
  const restante = fila
    .filter((c) => !abertas.has(c) && !pedidas.includes(c) && !aReconferir.includes(c))
    .slice(0, 200);

  const estado = {
    em: agora,
    ok: true,
    criadas: resultado.criadas ?? [],
    completadas: (resultado.completadas ?? []).length,
    naFila: restante.length,
    total,
    funda: fundaHoje,
  };

  await salvarVigia(estado, {
    vigiaFila: restante,
    vigiaTentadas: tentadasAgora,
    vigiaConferidas: conferidasAgora,
    ...(fundaHoje ? { vigiaFunda: hoje } : {}),
  });

  if (estado.criadas.length > 0) avisarNovas(estado.criadas);
  avisarEventos(resultado.completadas ?? []);

  /* Gravou algo: a plataforma aberta recarrega o quadro na hora, sem esperar a releitura de 3 min. */
  if (estado.criadas.length > 0 || estado.completadas > 0) avisarPlataforma().catch(() => {});

  await lerSegmento(plano, htmlDaCasa).catch(() => {});

  return estado;
}

/**
 * Comparação com o segmento (Fase 30, 1.107).
 *
 * Uma vez por dia, depois de uma volta que deu certo, a lista pública de
 * cada empresa parecida (as de `OperacaoConfig.concorrentesRA`) — a mesma
 * barra lateral de onde sai o painel oficial da Cardápio Web, que vai
 * junto sem outra ida ao portal. Na sua sessão, uma página por vez e com
 * folga entre elas; se o portal pedir verificação, para ali.
 */
async function lerSegmento(plano, htmlDaCasa) {
  const pedido = plano?.segmento;
  if (!pedido || pedido.lidoHoje || !Array.isArray(pedido.concorrentes)) return;

  const leituras = [];
  const casa = htmlDaCasa ? lerEmpresa(htmlDaCasa) : null;
  const painelDaCasa = htmlDaCasa ? lerPainel(htmlDaCasa) : null;
  if (casa && painelDaCasa) leituras.push({ slug: plano.empresa, ...casa, paineis: painelDaCasa });

  for (const slug of pedido.concorrentes.slice(0, 10)) {
    if (!/^[a-z0-9-]{2,80}$/.test(slug)) continue;
    await esperar(800);
    try {
      const html = await doPortal(enderecoDaEmpresa(slug));
      const empresa = lerEmpresa(html);
      const paineis = lerPainel(html);
      if (empresa && paineis) leituras.push({ slug, ...empresa, paineis });
    } catch (erro) {
      if (erro?.codigo === "portal-desafio") break;
    }
  }

  if (leituras.length) await chamar(CAMINHOS.raSegmento, {}, { leituras });
}

/** Uma notificação por volta, não uma por reclamação. */
function avisarNovas(criadas) {

  chrome.notifications.create(`cw-vigia-${Date.now()}`, {
    type: "basic",
    iconUrl: chrome.runtime.getURL("icones/icone-128.png"),
    title:
      criadas.length === 1
        ? "1 reclamação nova no Reclame Aqui"
        : `${criadas.length} reclamações novas no Reclame Aqui`,
    message: criadas
      .slice(0, 3)
      .map((c) => c.titulo)
      .join("\n")
      .slice(0, 240),
    contextMessage: "Já estão no quadro, na coluna Novo",
    priority: 2,
  });
}

/**
 * Réplica e avaliação acompanhadas (Fase 30, 1.96).
 *
 * O vigia já gravava a réplica (a coluna volta para "Aguardando nossa
 * réplica") e a avaliação (o caso fecha como Resolvido ou Não resolvido);
 * ninguém ficava sabendo até abrir o quadro. Agora cada uma vira um aviso,
 * e clicar abre o caso. Três ou mais chegam juntos, num aviso só.
 */
async function avisarEventos(completadas) {
  const eventos = completadas.filter((c) => c.evento && c.id);
  if (eventos.length === 0) return;

  const config = await lerConfig();
  const base = normalizarBase(config.base);
  const { avisosDePrazo = {} } = await chrome.storage.local.get("avisosDePrazo");

  const frase = (c) =>
    c.evento.tipo === "replica"
      ? `${c.protocolo}: o consumidor respondeu à resposta — responda a réplica`
      : `${c.protocolo}: avaliou${c.evento.nota != null ? ` com nota ${c.evento.nota}` : ""}${c.evento.resolvida ? " · resolvido" : " · não resolvido"}`;

  if (eventos.length >= 3) {
    const id = `cw-prazo-eventos-${Date.now()}`;
    avisosDePrazo[id] = base ? `${base}/reclame-aqui` : "";
    await chrome.storage.local.set({ avisosDePrazo });
    chrome.notifications.create(id, {
      type: "basic",
      iconUrl: chrome.runtime.getURL("icones/icone-128.png"),
      title: `${eventos.length} novidades no Reclame Aqui`,
      message: eventos.slice(0, 3).map(frase).join("\n").slice(0, 240),
      priority: 2,
    });
    return;
  }

  for (const c of eventos) {
    const id = `cw-prazo-evento-${c.protocolo}-${Date.now()}`;
    avisosDePrazo[id] = base ? `${base}/reclame-aqui/${c.id}` : "";
    chrome.notifications.create(id, {
      type: "basic",
      iconUrl: chrome.runtime.getURL("icones/icone-128.png"),
      title: c.evento.tipo === "replica" ? "Réplica no Reclame Aqui" : "Avaliação no Reclame Aqui",
      message: frase(c).slice(0, 240),
      priority: 2,
    });
  }
  await chrome.storage.local.set({ avisosDePrazo });
}

/* ============================================================
   ROTINA
============================================================ */

const ALARME = "cw-resumo";

async function atualizarEmSilencio() {
  try {
    const dados = await chamar(CAMINHOS.resumo);
    await aplicarContador(dados);
  } catch {
    /**
     * Falhar em silêncio é intencional: sem sessão, sem endereço ou
     * fora da VPN, a rotina de fundo não tem o que fazer, e transformar
     * isso em erro visível encheria a tela de aviso inútil. O popup
     * mostra a falha de verdade quando você abre.
     */
    await chrome.action.setBadgeText({ text: "" });
  }
}

function agendar() {

  chrome.alarms.create(ALARME, {
    delayInMinutes: 1,
    periodInMinutes: 30,
  });

  chrome.alarms.create(ALARME_LEMBRETE, {
    delayInMinutes: 1,
    periodInMinutes: CICLO_LEMBRETE_MIN,
  });

  chrome.alarms.clear(ALARME_VIGIA_ANTIGO);

  chrome.alarms.create(ALARME_VIGIA_RELOGIO, {
    delayInMinutes: 2,
    periodInMinutes: RELOGIO_DO_VIGIA_MIN,
  });
}

/* ============================================================
   PONTE COM A PLATAFORMA
============================================================ */

const PONTE = "cw-ponte";

/**
 * Põe `conteudo/ponte.js` nas páginas da própria plataforma.
 *
 * É o que deixa a plataforma pedir "leia o Reclame Aqui" — ao abrir, e
 * no botão da barra do quadro. A página não fala com a extensão sozinha:
 * ela não sabe o id da extensão, e o id de uma extensão descompactada
 * muda de máquina para máquina.
 *
 * Registrada **em tempo de execução**, e não no manifesto, porque o
 * endereço da plataforma é configurado nas Opções — o manifesto só
 * conhece o `localhost`. Sem permissão para o endereço, não registra:
 * a ponte segue a mesma permissão que todo o resto.
 */
/**
 * Avisa as abas da plataforma que o vigia gravou (20/10/2026). Antes a
 * reclamação atualizada só aparecia na releitura de três minutos — ou no
 * F5 —, e parecia que "a reclamação não atualiza na ferramenta".
 */
async function avisarPlataforma() {
  const config = await lerConfig();
  const base = normalizarBase(config.base);
  if (!base) return;
  const abas = await chrome.tabs.query({ url: padraoDeOrigem(base) });
  for (const aba of abas) {
    if (aba.id === undefined) continue;
    chrome.tabs.sendMessage(aba.id, { tipo: "vigiaGravou" }).catch(() => {});
  }
}

/*
  Um registro por vez (30/12/2026). Instalar, iniciar e mudar as Opções
  chamam juntos, e dois registros ao mesmo tempo davam "Duplicate script ID
  'cw-ponte'": 15 vezes no mês, sem ninguém ver.
*/
let filaDaPonte = Promise.resolve();
function registrarPonte() {
  filaDaPonte = filaDaPonte.then(registrarPonteAgora).catch(() => {});
  return filaDaPonte;
}

async function registrarPonteAgora() {

  const config = await lerConfig();
  const base = normalizarBase(config.base);
  const origem = base ? padraoDeOrigem(base) : "";
  const podeUsar = origem && (await chrome.permissions.contains({ origins: [origem] }));
  const [atual] = await chrome.scripting.getRegisteredContentScripts({ ids: [PONTE] });

  if (!podeUsar) {
    if (atual) await chrome.scripting.unregisterContentScripts({ ids: [PONTE] });
    return;
  }

  const ponte = {
    id: PONTE,
    matches: [origem],
    js: ["conteudo/ponte.js"],
    runAt: "document_start",
    persistAcrossSessions: true,
  };

  if (atual) await chrome.scripting.updateContentScripts([ponte]);
  else await chrome.scripting.registerContentScripts([ponte]);

  /*
    Abas da plataforma que já estavam abertas não recebem script
    registrado depois. Injetar nelas evita o "atualize a página" logo
    depois de instalar ou de trocar o endereço.
  */
  try {
    const abas = await chrome.tabs.query({ url: origem });

    for (const aba of abas) {
      if (aba.id === undefined) continue;
      chrome.scripting
        .executeScript({ target: { tabId: aba.id }, files: ["conteudo/ponte.js"] })
        .catch(() => {});
    }
  } catch {
    /* sem abas, ou sem acesso a elas: a próxima abertura recebe */
  }
}

chrome.runtime.onInstalled.addListener((detalhe) => {
  agendar();
  agendarAtualizacao();
  atualizarEmSilencio();
  registrarPonte();
  /* Recarregada com versão nova (13/11/2026): volta às abas abertas e avisa uma vez. */
  if (detalhe?.reason === "update") {
    voltarAsAbasAbertas().catch(() => {});
    const versao = chrome.runtime.getManifest().version;
    if (detalhe.previousVersion && detalhe.previousVersion !== versao) {
      chrome.notifications.create(`cw-atualizada-${versao}`, {
        type: "basic",
        iconUrl: chrome.runtime.getURL("icones/icone-128.png"),
        title: `Extensão atualizada para a ${versao}`,
        message: "Os painéis abertos já estão na versão nova. Não precisa recarregar nada.",
        priority: 0,
      });
    }
  }
});

chrome.runtime.onStartup.addListener(() => {
  agendar();
  agendarAtualizacao();
  registrarPonte();
  conferirAtualizacao({ motivo: "inicio" }).catch(() => {});
});

/* A cada 5 minutos: a pasta mudou? a plataforma está mais nova? (13/11/2026) */
async function rodadaDeAtualizacao() {
  const r = await conferirAtualizacao({ motivo: "relogio" });
  if (r?.dados?.atualizando) return;
  try {
    const dados = await chamar(CAMINHOS.sessao);
    const config = await lerConfig();
    await avisarSePlataformaMaisNova(dados?.versaoDaPlataforma, normalizarBase(config.base));
  } catch {
    /* sem sessão ou fora do ar: a próxima rodada confere */
  }
}

/* Trocar o endereço nas Opções move a ponte junto. */
chrome.storage.onChanged.addListener((mudancas, area) => {
  if (area === "sync" && mudancas["cw-reputacao-config"]) registrarPonte();
});

chrome.permissions.onAdded.addListener(() => registrarPonte());

/**
 * O atalho de teclado do painel (Fase 8.5).
 *
 * `Alt+Shift+C` na aba da frente. Sai daqui, e não de um `keydown` dentro
 * da página, porque o WhatsApp Web e o HugMe capturam teclas para os
 * próprios atalhos — um ouvinte na página perderia a combinação conforme
 * o foco, e um atalho que às vezes funciona é pior do que nenhum.
 *
 * Numa aba sem o painel (uma página qualquer), a mensagem não chega a
 * ninguém e o erro é engolido: não há o que abrir ali.
 */
/**
 * O caso rápido numa janelinha (04/11/2026): de qualquer site — inclusive
 * onde a extensão não entra —, sem pedir permissão de todos os sites. Uma
 * janela só: o atalho de novo traz a mesma para a frente.
 */
async function abrirCasoRapido() {
  const url = chrome.runtime.getURL("caso-rapido/caso-rapido.html");
  const { casoRapidoJanela } = await chrome.storage.session.get("casoRapidoJanela").catch(() => ({}));
  if (casoRapidoJanela) {
    try {
      await chrome.windows.update(casoRapidoJanela, { focused: true });
      return;
    } catch {
      /* fechada: abre outra */
    }
  }
  const janela = await chrome.windows.create({ url, type: "popup", width: 440, height: 620, focused: true });
  await chrome.storage.session.set({ casoRapidoJanela: janela.id }).catch(() => {});
}

chrome.commands?.onCommand?.addListener(async (comando) => {

  if (comando === "caso-rapido") {
    await abrirCasoRapido();
    return;
  }

  if (comando !== "alternar-painel") return;

  try {
    const [aba] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    if (aba?.id) {
      await chrome.tabs.sendMessage(aba.id, { tipo: "alternarPainel" });
    }
  } catch {
    /* Aba sem script de conteúdo: nada a alternar. */
  }
});

chrome.alarms.onAlarm.addListener((alarme) => {
  if (alarme.name === ALARME_ATUALIZACAO) rodadaDeAtualizacao().catch(() => {});
  if (alarme.name === ALARME) atualizarEmSilencio();
  if (alarme.name === ALARME_VIGIA_RELOGIO) {
    /* O vigia primeiro: o que ele grava (réplica, avaliação) é o que a IA lê. */
    vigiarPeloRelogio().catch(() => {}).finally(() => rodarIaPeloRelogio());
  }
  if (alarme.name === ALARME_LEMBRETE) {
    cobrarEtapas();
    avisarPrazos();
  }
});

chrome.notifications.onClicked.addListener(async (id) => {

  const config = await lerConfig();
  const base = normalizarBase(config.base);

  if (!base) return;

  /* Versão nova da extensão: a página Extensão, com o zip (13/11/2026). */
  if (id.startsWith("cw-atualizar:")) {
    chrome.tabs.create({ url: `${base}/extensao` });
    return;
  }

  /* Aviso de prazo: abre o caso (ou o quadro, no aviso agrupado). */
  if (id.startsWith("cw-prazo-")) {
    const { avisosDePrazo = {} } = await chrome.storage.local.get("avisosDePrazo");
    chrome.tabs.create({ url: avisosDePrazo[id] || `${base}/reclame-aqui` });
    return;
  }

  /* O que a IA do dia fez: o Meu dia, onde cada ação tem o desfazer. */
  if (id.startsWith("cw-ia-")) {
    chrome.tabs.create({ url: `${base}/meu-dia` });
    return;
  }

  // Cobrança de etapa e reclamação nova levam ao quadro; o resto, ao painel do dia.
  chrome.tabs.create({
    url:
      id.startsWith("cw-etapa-") || id.startsWith("cw-vigia-")
        ? `${base}/reclame-aqui`
        : `${base}/dashboard`,
  });
});
