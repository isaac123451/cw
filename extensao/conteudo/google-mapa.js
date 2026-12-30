/**
 * O perfil da Cardápio Web no Google Maps: as avaliações entram sozinhas (30/12/2026).
 *
 * "As avaliações do Google poderiam ser puxadas automaticamente também, são da
 * Cardápio Web." Com o perfil aberto, o que está na tela é lido e vai para a
 * plataforma. O botão **Trazer do Google**, na tela Google da plataforma, abre o
 * perfil, pede todas e volta.
 *
 * **Só o que a pessoa abriu.** A extensão não visita o Google por conta própria:
 * lê a página que está na frente de quem está usando, como quem copia e cola.
 *
 * **A regra não mora aqui.** O que é novo, o que mudou de nota, a classificação e o
 * casamento com o promotor do NPS são do servidor (`guardarLeituraDoGoogle`). A
 * leitura é a mesma de `lerPaginaDoGoogle`, que atende quem copia a página: parte
 * do rótulo de acessibilidade das estrelas, porque as classes do Google mudam a
 * cada versão.
 */
(() => {
  const CW = window.CWReputacao;
  if (!CW || CW.googleMapa) return;

  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ============================================================
     LER
  ============================================================ */

  /** "1 estrela" e "Rated 4.0 out of 5". Resumo ("5 estrelas, 18 avaliações") e média ("4,4 estrelas") não contam. */
  function estrelasDoRotulo(rotulo) {
    const t = String(rotulo ?? "").trim();
    const m =
      t.match(/^([1-5])\s*(?:estrelas?|stars?)$/i) ??
      t.match(/^(?:classificad\w+|rated)[^\d]{0,14}([1-5])(?:[.,]0)?\s*(?:de|out of|em)\s*5\b/i);
    return m ? Number(m[1]) : 0;
  }

  const hojeNoBrasil = () =>
    new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

  const somarDias = (dia, n) =>
    new Date(Date.parse(`${dia}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

  /** 31/03 menos um mês é 28/02, e não 03/03. */
  function comUltimoDia(ano, mes, dia) {
    const primeiro = new Date(Date.UTC(ano, mes - 1, 1));
    const ultimo = new Date(
      Date.UTC(primeiro.getUTCFullYear(), primeiro.getUTCMonth() + 1, 0),
    ).getUTCDate();
    primeiro.setUTCDate(Math.min(dia, ultimo));
    return primeiro.toISOString().slice(0, 10);
  }

  const POR_EXTENSO = { um: 1, uma: 1, a: 1, an: 1, dois: 2, duas: 2 };

  /** "9 meses atrás", "há 2 semanas", "a week ago": o dia, contando de hoje. */
  function dataRelativa(texto, hoje) {
    const m = String(texto)
      .toLowerCase()
      .match(
        /(\d+|um|uma|a|an|dois|duas)\s+(anos?|years?|m[êe]s|meses|months?|semanas?|weeks?|dias?|days?|horas?|hours?|minutos?|minutes?)(?![\p{L}])/u,
      );
    if (!m) {
      if (/\b(hoje|agora|just now)\b/i.test(texto)) return hoje;
      return /\bontem\b/i.test(texto) ? somarDias(hoje, -1) : null;
    }
    const n = POR_EXTENSO[m[1]] ?? Number(m[1]);
    const u = m[2];
    const [ano, mes, dia] = hoje.split("-").map(Number);
    if (/^(ano|year)/.test(u)) return comUltimoDia(ano - n, mes, dia);
    if (/^(m[êe]s|meses|month)/.test(u)) return comUltimoDia(ano, mes - n, dia);
    return somarDias(hoje, /^(semana|week)/.test(u) ? -7 * n : /^(dia|day)/.test(u) ? -n : 0);
  }

  /** O comentário é a linha mais comprida que não é nome, data nem botão. */
  function maiorTexto(linhas, autor) {
    const maior = linhas
      .filter(
        (l) =>
          l !== autor &&
          !/^(local guide|guia local)\b|^\d+ (avalia|foto|review|photo)|^(gostei|compartilhar|mais|curtir|like|share|more|nov[ao]|new)$/i.test(
            l,
          ) &&
          !(l.length < 40 && dataRelativa(l, "2026-01-01")),
      )
      .reduce((a, b) => (b.length > a.length ? b : a), "");
    return maior.length >= 3 ? maior : "";
  }

  /** O texto de um pedaço da página. A quebra de linha do comentário é um <br>, e não acaba com ele. */
  function textoDaFolha(el) {
    if (el.children.length === 0) return (el.textContent ?? "").trim();
    return [...el.childNodes]
      .map((n) => (n.nodeName === "BR" ? "\n" : (n.textContent ?? "")))
      .join("")
      .trim();
  }

  function ler(raiz = document) {
    const hoje = hojeNoBrasil();
    const lidas = new Map();

    for (const el of raiz.querySelectorAll("[data-review-id] [aria-label]")) {
      const estrelas = estrelasDoRotulo(el.getAttribute("aria-label"));
      if (!estrelas) continue;

      const dentro = el.closest("[data-review-id]");
      const referencia = dentro.getAttribute("data-review-id");
      if (!referencia || lidas.has(referencia)) continue;

      /* O mesmo número se repete nos blocos de dentro: vale o de fora. */
      let cartao = dentro;
      for (let p = dentro.parentElement; p; p = p.parentElement)
        if (p.getAttribute("data-review-id") === referencia) cartao = p;

      const linhas = [...cartao.querySelectorAll("*")]
        .filter((x) => [...x.children].every((f) => f.nodeName === "BR"))
        .map(textoDaFolha)
        .filter((t) => t.length > 1);

      const autor = (
        cartao.getAttribute("aria-label") ??
        cartao.querySelector("[data-href*='/contrib/'] div, a[href*='/contrib/'] div")
          ?.textContent ??
        linhas.find((l) => /\p{L}/u.test(l) && l.length <= 60) ??
        ""
      ).trim();
      if (!autor) continue;

      const daEmpresa = linhas.findIndex((l) =>
        /^(resposta d[aeo] |response from )|\((propriet[áa]rio|owner)\)$/i.test(l),
      );
      const dela = daEmpresa < 0 ? linhas : linhas.slice(0, daEmpresa);
      const nossas = daEmpresa < 0 ? [] : linhas.slice(daEmpresa + 1);
      const quando = dela.find((l) => l.length < 40 && dataRelativa(l, hoje));
      const resposta = maiorTexto(nossas, autor);

      lidas.set(referencia, {
        estrelas,
        autor,
        texto: maiorTexto(dela, autor) || undefined,
        publicadaEm: (quando && dataRelativa(quando, hoje)) || hoje,
        referencia,
        resposta: resposta || undefined,
        respondidaEm: resposta
          ? (nossas.map((l) => (l.length < 40 ? dataRelativa(l, hoje) : null)).find(Boolean) ??
            undefined)
          : undefined,
      });
    }

    return [...lidas.values()];
  }

  CW.googleMapa = { ler, estrelasDoRotulo, dataRelativa };

  /* ============================================================
     O PERFIL CERTO
  ============================================================ */

  /** A identificação do perfil no endereço do Maps; o título é a segunda pista. */
  const PERFIL = "0xdf06c79358e85826";
  const ehOPerfil = () =>
    location.href.includes(PERFIL) ||
    /^card[áa]pio web - google maps$/i.test(document.title.trim());

  /* ============================================================
     O RECADO NO CANTO
  ============================================================ */

  let caixa = null;
  let fechado = false;

  function recado(texto, acao) {
    if (fechado) return;
    if (!caixa) {
      const casa = document.createElement("div");
      casa.style.cssText = "position:fixed;right:16px;top:72px;z-index:2147483000";
      const sombra = casa.attachShadow({ mode: "open" });
      sombra.innerHTML = `
        <style>
          .c{display:flex;align-items:center;gap:10px;max-width:340px;padding:10px 10px 10px 14px;border-radius:12px;border:1px solid #e4e4e7;background:#fff;color:#27272a;font:500 13px/1.45 "CW Geist",ui-sans-serif,system-ui,sans-serif;box-shadow:0 8px 24px -12px rgba(24,24,27,.28);animation:e .22s ease-out}
          .p{width:8px;height:8px;border-radius:50%;background:#7420c4;flex:none}
          .t{flex:1;min-width:0}
          button{font:inherit;border:0;cursor:pointer;border-radius:8px}
          .a{padding:5px 10px;background:#7420c4;color:#fff}
          .a:hover{background:#5b17a0}
          .x{padding:2px 7px;background:none;color:#a1a1aa}
          .x:hover{color:#27272a;background:#f4f4f5}
          @keyframes e{from{opacity:0;transform:translateY(-6px)}}
          @media (prefers-reduced-motion:reduce){.c{animation:none}}
        </style>
        <div class="c" role="status"><span class="p"></span><span class="t"></span><button class="a" type="button" hidden></button><button class="x" type="button" aria-label="Fechar">×</button></div>`;
      sombra.querySelector(".x").addEventListener("click", () => {
        fechado = true;
        casa.remove();
        caixa = null;
      });
      document.body.append(casa);
      caixa = sombra;
      CW.registrarFonte?.();
    }
    caixa.querySelector(".t").textContent = texto;
    const botao = caixa.querySelector(".a");
    botao.hidden = !acao;
    if (acao) {
      botao.textContent = acao.nome;
      botao.onclick = acao.fazer;
    }
  }

  const plural = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;

  /** "3 novas, 1 mudou". Nada de novo também é notícia. */
  function resumoDe(r) {
    const partes = [
      r.novas > 0 && plural(r.novas, "nova", "novas"),
      r.mudaram > 0 && plural(r.mudaram, "atualizada", "atualizadas"),
    ].filter(Boolean);
    return partes.length ? partes.join(", ") : "nada de novo";
  }

  /* ============================================================
     MANDAR
  ============================================================ */

  const enviadas = new Set();
  const marca = (l) =>
    [l.referencia, l.estrelas, l.texto?.length ?? 0, l.resposta?.length ?? 0].join("|");
  /** A plataforma antiga não recebe a página inteira: não adianta insistir. */
  let semEsteRecurso = false;
  let acumulado = { novas: 0, mudaram: 0 };

  async function mandar(lidas) {
    const r = await CW.enviar({ tipo: "registrarAvaliacaoGoogle", corpo: { lidas } });
    const d = r?.dados;
    if (!r?.ok || d?.erro || typeof d?.lidas !== "number") {
      if (/de 1 a 5 estrelas/i.test(d?.erro ?? r?.erro ?? "")) semEsteRecurso = true;
      return {
        ok: false,
        erro: semEsteRecurso
          ? "Isto funciona com o CW Reputação novo. Troque no botão da extensão."
          : (d?.erro ?? r?.erro ?? "Não deu para guardar agora."),
      };
    }
    for (const l of lidas) enviadas.add(marca(l));
    acumulado = { novas: acumulado.novas + d.novas, mudaram: acumulado.mudaram + d.mudaram };
    return { ok: true, dados: d };
  }

  /* ============================================================
     TRAZER TODAS, NO CLIQUE
  ============================================================ */

  let trazendo = false;
  /** A leitura do que apareceu na tela, mandando agora. O pedido de todas espera por ela. */
  let mandando = false;
  /** A pessoa já pediu todas nesta página: não oferece de novo. */
  let pediu = false;

  const rolavelDe = (el) => {
    for (let p = el?.parentElement; p && p !== document.body; p = p.parentElement)
      if (
        p.scrollHeight > p.clientHeight + 40 &&
        /(auto|scroll)/.test(getComputedStyle(p).overflowY)
      )
        return p;
    return null;
  };

  const quantasNaTela = () =>
    new Set(
      [...document.querySelectorAll("[data-review-id]")].map((e) =>
        e.getAttribute("data-review-id"),
      ),
    ).size;

  /** O total que o Google anuncia ("21 avaliações"), para dizer quanto falta. */
  function totalAnunciado() {
    for (const el of document.querySelectorAll("[aria-label]")) {
      const m = el.getAttribute("aria-label").match(/^([\d.]+)\s+(avalia[çc][õo]es|reviews)$/i);
      if (m) return Number(m[1].replace(/\./g, ""));
    }
    return 0;
  }

  /** Sem login no Google, ele mostra só as primeiras e este botão, que pede para entrar. */
  const limitada = () =>
    [...document.querySelectorAll("button")].some((b) =>
      /^(ver )?mais avalia[çc][õo]es \(\d+\)|^(see )?more reviews \(\d+\)/i.test(
        (b.getAttribute("aria-label") ?? b.textContent ?? "").trim(),
      ),
    );

  async function trazerTodas() {
    if (trazendo) return { ok: false, erro: "A leitura já está em andamento." };
    trazendo = true;
    pediu = true;
    fechado = false;
    try {
      recado("Abrindo as avaliações");
      for (let i = 0; i < 50 && mandando; i += 1) await espera(200);
      for (let i = 0; i < 24 && !document.querySelector("[data-review-id]"); i += 1) {
        const aba = [...document.querySelectorAll("[role=tab]")].find((t) =>
          /avalia|review/i.test(t.getAttribute("aria-label") ?? t.textContent ?? ""),
        );
        if (aba && aba.getAttribute("aria-selected") !== "true") aba.click();
        await espera(600);
      }
      if (!document.querySelector("[data-review-id]"))
        return { ok: false, erro: "O Google não mostrou as avaliações agora. Tente de novo." };

      const total = totalAnunciado();
      let parado = 0;
      let antes = 0;
      /* Oito voltas sem crescer é o fim da lista; no meio delas, a rede pode estar buscando mais. */
      for (let volta = 0; volta < 120 && parado < 8; volta += 1) {
        const agora = quantasNaTela();
        void CW.enviar({ tipo: "googleAndando" });
        recado(total ? `Lendo ${Math.min(agora, total)} de ${total}` : `Lendo ${agora}`);
        if (total && agora >= total) break;
        parado = agora > antes ? 0 : parado + 1;
        if (parado >= 4 && limitada()) break;
        antes = agora;
        const lista = rolavelDe(document.querySelector("[data-review-id]"));
        if (lista) lista.scrollTop = lista.scrollHeight;
        await espera(700);
      }

      /* O comentário comprido vem cortado: abre todos antes de ler. */
      for (const b of document.querySelectorAll(
        "[data-review-id] button[aria-expanded='false'][aria-label]",
      ))
        if (/^(ver mais|see more|mais|more)$/i.test(b.getAttribute("aria-label"))) b.click();
      await espera(500);

      const lidas = ler();
      if (lidas.length === 0)
        return { ok: false, erro: "Não consegui ler as avaliações desta página." };
      const r = await mandar(lidas);
      if (!r.ok) {
        recado(r.erro, { nome: "Tentar de novo", fazer: () => void trazerTodas() });
        return r;
      }
      const faltou = total > lidas.length && limitada();
      recado(
        faltou
          ? `Li ${lidas.length} de ${total}. O Google só mostra todas para quem entrou na conta dele.`
          : `Avaliações no CW Reputação: ${resumoDe(acumulado)}.`,
      );
      /* O que entrou enquanto a página abria também é desta leitura. */
      return { ok: true, dados: { ...r.dados, ...acumulado, total, faltou } };
    } finally {
      trazendo = false;
    }
  }

  /* A plataforma pediu (botão Trazer do Google), pelo service worker. */
  globalThis.chrome?.runtime?.onMessage?.addListener((mensagem, _de, responder) => {
    if (mensagem?.tipo === "googlePronto") {
      responder({ ok: ehOPerfil() });
      return undefined;
    }
    if (mensagem?.tipo !== "googleTrazerTodas") return undefined;
    trazerTodas().then(responder, (erro) =>
      responder({ ok: false, erro: String(erro?.message ?? erro) }),
    );
    return true;
  });

  /* ============================================================
     O QUE APARECE, ENTRA
  ============================================================ */

  let avisou = false;

  async function olhar() {
    if (trazendo || mandando || semEsteRecurso || document.hidden || !ehOPerfil()) return;
    const lidas = ler();
    const novas = lidas.filter((l) => !enviadas.has(marca(l)));

    if (novas.length === 0) {
      if (!avisou && lidas.length === 0) {
        avisou = true;
        recado("As avaliações deste perfil entram no CW Reputação.", {
          nome: "Trazer todas",
          fazer: () => void trazerTodas(),
        });
      }
      return;
    }

    mandando = true;
    try {
      const r = await mandar(novas);
      if (!r.ok) {
        if (semEsteRecurso) recado(r.erro);
        /* Sem rede ou sem login: marca como vistas para não insistir a cada volta. */
        else for (const l of novas) enviadas.add(marca(l));
        return;
      }
      avisou = true;
      const total = totalAnunciado();
      /* Enquanto mandava, a pessoa pediu todas: quem fala agora é aquela leitura. */
      if (trazendo) return;
      recado(
        `${plural(enviadas.size, "avaliação lida", "avaliações lidas")}: ${resumoDe(acumulado)}.`,
        total > lidas.length && !pediu
          ? { nome: "Trazer todas", fazer: () => void trazerTodas() }
          : undefined,
      );
    } finally {
      mandando = false;
    }
  }

  setInterval(() => {
    olhar().catch((erro) => console.warn("[CW] leitura do Google falhou nesta volta", erro));
  }, 2500);
})();
