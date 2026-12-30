/**
 * "Faça agora": o próximo passo com este contato (30/12/2026).
 *
 * O painel dizia o que fazer em três lugares (uma faixa no alto, a sugestão
 * da IA embaixo e uma lista no fim), e nenhum trazia a mensagem pronta no
 * lugar certo. Agora é um cartão só, sempre no mesmo lugar: o passo, o
 * porquê, a mensagem para pôr na conversa e o botão que registra. O que vem
 * depois fica numa linha, fechado.
 *
 * O passo e a mensagem vêm do servidor (`passos`, em /api/extensao/contexto),
 * das mesmas regras da ficha. Com a IA ligada, a mensagem escrita por ela
 * lendo a conversa entra como segunda opção. Nada é enviado daqui: o texto
 * vai para a caixa, e quem manda é a pessoa.
 */
(() => {
  const CW = window.CWReputacao;
  const P = window.__cwPainel;

  if (!CW || !P || P.pronto) return;

  /** O que a tela está mostrando neste contato. Trocou de contato, recomeça. */
  const estado = { contato: "", passo: 0, fonte: "pronta", editadas: {}, feitos: {}, momento: null };

  function doContato() {
    const contato = P.chaveConsulta ?? "";
    if (estado.contato !== contato) {
      Object.assign(estado, { contato, passo: 0, fonte: "", editadas: {}, feitos: {}, momento: null });
    }
    return estado;
  }

  /**
   * De qual frente é o número em que estamos logados.
   *
   * São dois aparelhos: um do Reclame Aqui e um do NPS e das Redes. No do
   * NPS, o primeiro passo é o do NPS, mesmo que o cliente tenha uma
   * reclamação antiga.
   */
  function frenteDoAparelho() {
    const nosso = String(CW.numeroDaConta?.() || "").replace(/\D/g, "").slice(-8);
    const deles = (P.numerosDeTrabalho ?? []).map((n) => String(n).slice(-8));
    if (nosso.length !== 8 || deles.length !== 2) return "";
    return nosso === deles[0] ? "reclame-aqui" : nosso === deles[1] ? "nps-redes" : "";
  }

  P.passosDaVez = function passosDaVez(dados = P.ultimoDado) {
    const passos = Array.isArray(dados?.passos) ? dados.passos : [];
    const aparelho = frenteDoAparelho();
    if (!aparelho) return passos;
    const daqui = (p) => (aparelho === "reclame-aqui") === (p.frente === "reclame-aqui");
    return [...passos].sort((a, b) => Number(daqui(b)) - Number(daqui(a)));
  };

  /** O servidor desta plataforma já manda os passos? A antiga não manda, e o painel segue como era. */
  P.temPassos = (dados = P.ultimoDado) => Array.isArray(dados?.passos);

  const COMO_FALAR = new Set(["escalar", "escutar", "assumir", "meet", "audio", "esperar-area"]);

  function linhaDoMomento() {
    const m = estado.momento;
    if (!m?.titulo || !COMO_FALAR.has(m.acao)) return "";
    const tom = m.acao === "escalar" ? " perigo" : "";
    return `<details class="faca-jeito${tom}">
      <summary>${CW.icone("alerta", 13)}<span>${CW.escapar(m.titulo)}</span></summary>
      ${m.porque?.length ? `<p>Porque ${CW.escapar(m.porque.join(", "))}.</p>` : ""}
      ${(m.roteiro ?? []).length ? `<ol>${m.roteiro.map((r) => `<li>${CW.escapar(r)}</li>`).join("")}</ol>` : ""}
    </details>`;
  }

  /** As mensagens que cabem no passo: a da ficha e, com a IA ligada, a da conversa. */
  function opcoesDeTexto(passo) {
    const ia = P.sugestaoDaIa?.();
    const lista = [];
    if (ia?.texto) lista.push({ id: "conversa", rotulo: "Pela conversa", texto: ia.texto, provas: ia.provas });
    if (passo?.mensagem) lista.push({ id: "pronta", rotulo: "Pronta", texto: passo.mensagem });
    return lista;
  }

  function miolo(dados) {
    const e = doContato();
    const passos = P.passosDaVez(dados);
    const ia = P.sugestaoDaIa?.();
    const passo =
      passos[Math.min(e.passo, passos.length - 1)] ??
      (ia ? { titulo: ia.passo, porque: ia.porque, sobre: "Pela conversa", urgente: false } : null);

    if (!passo) {
      return `<div class="faca-calma">${CW.icone("ok", 18)}<span><b>Nada pendente aqui</b>Este contato está em dia.</span></div>${linhaDoMomento()}`;
    }

    const textos = opcoesDeTexto(passo);
    const escolhida = textos.find((t) => t.id === e.fonte) ?? textos[0];
    const chave = `${passo.sobre}|${passo.titulo}|${escolhida?.id ?? ""}`;
    const texto = e.editadas[chave] ?? escolhida?.texto ?? "";
    const feito = e.feitos[`${passo.sobre}|${passo.titulo}`];
    const outros = passos.map((p, i) => ({ p, i })).filter(({ p }) => p !== passo);
    const temCaixa = Boolean(CW.temCaixa?.());

    return `
      <div class="faca-topo">
        <span class="faca-olho${passo.urgente ? " urgente" : ""}">${passo.espera ? "Por enquanto" : "Faça agora"}</span>
        <span class="faca-sobre">${CW.escapar(passo.sobre ?? "")}</span>
      </div>
      <h2>${CW.escapar(passo.titulo)}</h2>
      ${passo.porque ? `<p class="faca-porque">${CW.escapar(passo.porque)}</p>` : ""}
      ${linhaDoMomento()}
      ${
        escolhida
          ? `<div class="faca-msg">
              ${
                textos.length > 1
                  ? `<div class="faca-fontes" role="tablist" aria-label="Qual mensagem">${textos
                      .map(
                        (t) =>
                          `<button type="button" role="tab" data-acao="faca-fonte" data-fonte="${t.id}" aria-selected="${t === escolhida}">${CW.escapar(t.rotulo)}</button>`
                      )
                      .join("")}</div>`
                  : ""
              }
              <textarea class="faca-texto" data-chave="${CW.escapar(chave)}" data-original="${CW.escapar(escolhida.texto)}" spellcheck="true" aria-label="Mensagem para o cliente">${CW.escapar(texto)}</textarea>
            </div>`
          : ""
      }
      <div class="faca-acoes">
        ${
          escolhida
            ? `<button type="button" class="acao" data-acao="${temCaixa ? "faca-colar" : "faca-copiar"}">${CW.icone(temCaixa ? "colar" : "copiar", 14)}${temCaixa ? "Pôr na conversa" : "Copiar mensagem"}</button>`
            : ""
        }
        ${
          passo.link?.url
            ? `<button type="button" class="acao" data-acao="abrir" data-url="${CW.escapar(passo.link.url)}">${CW.icone("fora", 14)}${CW.escapar(passo.link.rotulo ?? "Abrir")}</button>`
            : ""
        }
        ${
          passo.registrar && P.podeEscrever?.(dados) !== false
            ? feito
              ? `<span class="faca-feito">${CW.icone("ok", 14)}Registrado</span>`
              : `<button type="button" class="passo" data-acao="faca-registrar">${CW.escapar(passo.registrar.rotulo ?? "Já mandei")}</button>`
            : ""
        }
      </div>
      ${escolhida?.id === "conversa" ? P.blocoProvas?.({ provas: escolhida.provas, bloco: "copiloto", texto: escolhida.texto }) ?? "" : ""}
      ${
        outros.length
          ? `<div class="faca-depois"><span>Depois:</span>${outros
              .map(
                ({ p, i }) =>
                  `<button type="button" data-acao="faca-trocar" data-passo="${i}" title="${CW.escapar(p.sobre ?? "")}">${CW.escapar(p.titulo)}</button>`
              )
              .join("")}</div>`
          : ""
      }`;
  }

  P.blocoFacaAgora = function blocoFacaAgora(dados) {
    if (!P.temPassos(dados)) return "";
    return `<section class="faca" data-bloco="faca-agora" aria-label="Faça agora">${miolo(dados)}</section>`;
  };

  /** A caixa do texto cresce com ele: rolar dentro de uma caixinha esconde o fim da mensagem. */
  function ajustarAltura(area) {
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${Math.min(area.scrollHeight + 2, 230)}px`;
  }

  P.redesenharFacaAgora = function redesenharFacaAgora() {
    const cartao = P.corpo?.querySelector('[data-bloco="faca-agora"]');
    if (!cartao) return;
    /* Quem está escrevendo não perde o cursor por causa de uma sugestão que chegou. */
    if (cartao.contains(P.raiz?.getRootNode()?.activeElement) && P.raiz.getRootNode().activeElement?.tagName === "TEXTAREA") return;
    const html = miolo(P.ultimoDado);
    if (cartao.dataset.html === html) return;
    cartao.dataset.html = html;
    cartao.innerHTML = html;
    ajustarAltura(cartao.querySelector(".faca-texto"));
  };

  /** Depois de cada desenho do painel: a altura do texto e o que se lembra dele. */
  P.ligarFacaAgora = function ligarFacaAgora() {
    ajustarAltura(P.corpo?.querySelector(".faca-texto"));
  };

  /** "Reconheça o erro antes de explicar": o jeito de falar que a conversa pede. */
  P.guardarMomento = function guardarMomento(momento) {
    doContato().momento = momento ?? null;
    P.redesenharFacaAgora();
  };

  const textoDaTela = () => P.corpo?.querySelector(".faca-texto")?.value.trim() ?? "";

  function aprenderCom(area) {
    const original = (area?.dataset.original ?? "").trim();
    const editada = area?.value.trim() ?? "";
    if (!editada || editada === original || area.dataset.aprendido === editada) return;
    area.dataset.aprendido = editada;
    CW.enviar({ tipo: "aprenderResposta", tom: "faca-agora", original, editada });
  }

  P.acoesDoFacaAgora = {
    "faca-colar": async (botao) => {
      const texto = textoDaTela();
      if (!texto) return;
      botao.disabled = true;
      const r = await CW.colarNaCaixa(texto);
      botao.disabled = false;
      if (!r.ok) {
        CW.notificar?.(r.motivo.replace(/^./, (c) => c.toUpperCase()), "erro");
        return;
      }
      aprenderCom(P.corpo.querySelector(".faca-texto"));
      CW.notificar?.("Está na conversa. Confira e mande com Enter.");
      P.corpo.querySelector('[data-acao="faca-registrar"]')?.classList.add("vez");
    },

    "faca-copiar": async (botao) => {
      const texto = textoDaTela();
      if (!texto) return;
      aprenderCom(P.corpo.querySelector(".faca-texto"));
      await P.copiar(botao, texto);
      P.corpo.querySelector('[data-acao="faca-registrar"]')?.classList.add("vez");
    },

    "faca-fonte": (botao) => {
      estado.fonte = botao.dataset.fonte;
      P.redesenharFacaAgora();
    },

    "faca-trocar": (botao) => {
      estado.passo = Number(botao.dataset.passo) || 0;
      P.redesenharFacaAgora();
    },

    "faca-registrar": async (botao) => {
      const passo = P.passosDaVez()[Math.min(estado.passo, P.passosDaVez().length - 1)];
      const r = passo?.registrar;
      if (!r) return;
      const rotulo = botao.textContent;
      botao.disabled = true;
      botao.textContent = "Registrando…";
      const resposta = r.npsId
        ? await CW.enviar({
            tipo: "registrarNps",
            registro: { id: r.npsId, acao: "tentativa", nota: "Mandei mensagem pelo WhatsApp", canal: "WhatsApp" },
          })
        : await CW.enviar({ tipo: "tratativa", corpo: { protocolo: r.protocolo, tipo: r.tipo, canal: P.canalDoContato?.() ?? "WhatsApp" } });
      if (!resposta?.ok || resposta.dados?.erro) {
        botao.disabled = false;
        botao.textContent = rotulo;
        CW.notificar?.(resposta?.dados?.erro ?? resposta?.erro ?? "Não foi registrado. Tente de novo.", "erro");
        return;
      }
      estado.feitos[`${passo.sobre}|${passo.titulo}`] = true;
      P.redesenharFacaAgora();
      CW.notificar?.("Registrado na ficha.");
      /* O passo seguinte vem do servidor, com o que acabou de mudar. */
      setTimeout(() => {
        if (P.vista === "contato") P.consultar(true);
      }, 900);
    },
  };

  /** O que a pessoa mudou no texto sobrevive ao redesenho. */
  P.guardarEdicaoDoFacaAgora = function guardarEdicaoDoFacaAgora(area) {
    doContato().editadas[area.dataset.chave] = area.value;
    ajustarAltura(area);
  };

  /* ============================================================
     DE ONDE TIREI, E SE ACERTOU
  ============================================================ */

  const provasNaTela = new Map();
  let numeroDaProva = 0;

  /**
   * A linha embaixo de todo texto escrito pela IA: o que ela disse e não
   * estava no material (já saiu do texto), de onde saiu cada fato, e o
   * "Acertou" ou "Errou" de quem usou. "Errou" com uma frase ensina na hora.
   */
  P.blocoProvas = function blocoProvas({ provas, bloco, texto, tema }) {
    const id = `prova-${++numeroDaProva}`;
    const caso = (P.ultimoDado?.casos ?? []).find((c) => c.aberto) ?? (P.ultimoDado?.casos ?? [])[0];
    provasNaTela.set(id, { bloco, texto, tema: tema ?? caso?.titulo ?? "" });
    const achados = provas?.achados ?? [];
    const tirados = provas?.tirados ?? [];
    return `<div class="provas" data-prova="${id}">
      ${tirados.length ? `<p class="provas-fora">${bloco === "assistente" ? "Não achei na base" : "Tirei do texto, porque não estava no material"}: ${tirados.map((t) => CW.escapar(t.trecho)).join(", ")}.</p>` : ""}
      <div class="provas-linha">
        ${
          achados.length
            ? `<details><summary>De onde tirei</summary><ul>${achados
                .map((a) => `<li><b>${CW.escapar(a.trecho)}</b> · ${CW.escapar(a.fonte)}<span>${CW.escapar(a.linha)}</span></li>`)
                .join("")}</ul></details>`
            : "<span></span>"
        }
        <span class="provas-voto">
          <button type="button" data-acao="ia-acertou">Acertou</button>
          <button type="button" data-acao="ia-errou" aria-expanded="false">Errou</button>
        </span>
      </div>
      <form class="provas-motivo" hidden><input class="campo" maxlength="300" placeholder="O que é certo? Uma frase basta." aria-label="O que é certo"><button type="button" class="acao" data-acao="ia-ensinar">Salvar</button></form>
    </div>`;
  };

  async function opinar(caixa, acertou, motivo = "") {
    const p = provasNaTela.get(caixa?.dataset.prova);
    if (!p) return;
    const voto = caixa.querySelector(".provas-voto");
    const r = await CW.enviar({ tipo: "opiniaoDaIa", opiniao: { ...p, acertou, motivo } });
    const deu = r?.ok && r.dados?.ok;
    caixa.querySelector(".provas-motivo").hidden = true;
    voto.textContent = deu ? (r.dados.aprendeu ? "Anotado. Na próxima ela já sabe." : "Anotado.") : "Não foi guardado agora.";
  }

  P.acoesDasProvas = {
    "ia-acertou": (botao) => opinar(botao.closest(".provas"), true),
    "ia-errou": (botao) => {
      const form = botao.closest(".provas").querySelector(".provas-motivo");
      form.hidden = !form.hidden;
      botao.setAttribute("aria-expanded", String(!form.hidden));
      if (!form.hidden) form.querySelector("input").focus();
    },
    "ia-ensinar": (botao) => {
      const caixa = botao.closest(".provas");
      opinar(caixa, false, caixa.querySelector(".provas-motivo input").value.trim());
    },
  };
})();
