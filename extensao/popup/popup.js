import { PLATAFORMAS } from "../comum/config.js";

/**
 * O botão da extensão.
 *
 * Responde, de qualquer site: o que eu faço agora, e está tudo bem? O próximo
 * passo vem primeiro, com um botão só. Depois a nota, o que pede atenção e o
 * que a extensão fez sozinha. Refeito em 30/12/2026 com o desenho novo da
 * plataforma: eram oito blocos do mesmo tamanho, e a pessoa tinha de procurar.
 *
 * Os números vêm prontos de `/api/extensao/resumo`, os mesmos das telas.
 */
const conteudo = document.getElementById("conteudo");
const quem = document.getElementById("quem");

let base = "";

const escapar = (valor) =>
  String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const enviar = (mensagem) =>
  new Promise((resolver) => {
    chrome.runtime.sendMessage(mensagem, (resposta) => {
      const falha = chrome.runtime.lastError;
      resolver(falha ? { ok: false, codigo: "extensao", erro: falha.message } : resposta);
    });
  });

/* Só http(s): parte dos endereços vem do banco. */
function abrir(url) {
  if (/^https?:\/\//i.test(url ?? "")) chrome.tabs.create({ url });
}

const daBase = (caminho) => (/^https?:\/\//i.test(caminho ?? "") ? caminho : `${base}${caminho ?? "/"}`);

const decimal = (valor) =>
  Number.isFinite(Number(valor))
    ? Number(valor).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    : "—";

const plural = (n, um, varios) => `${n} ${Number(n) === 1 ? um : varios}`;

const hora = (em) =>
  new Date(em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

/* "ID 256873207" no Reclame Aqui, o protocolo no resto (16/11/2026). */
const rotuloDoCaso = (caso) =>
  caso?.idRa && String(caso?.protocolo ?? "").startsWith("RA-") ? `ID ${caso.idRa}` : String(caso?.protocolo ?? "");

/* ---------- a nota mês a mês ---------- */

/**
 * A linha da nota, sem eixo: aqui ela só diz para onde está indo. A escala
 * tem piso de meio ponto, porque doze meses entre 8,3 e 8,6 não são uma
 * montanha.
 */
function linhaDaNota(serie) {
  if (!Array.isArray(serie) || serie.length < 2) return "";
  const notas = serie.map((p) => p.nota);
  const meio = (Math.min(...notas) + Math.max(...notas)) / 2;
  const alcance = Math.max(Math.max(...notas) - Math.min(...notas), 0.5);
  const x = (i) => 3 + (i * 134) / (serie.length - 1);
  const y = (v) => 23 - ((v - (meio - alcance / 2)) / alcance) * 20;
  const pontos = serie.map((p, i) => `${x(i).toFixed(1)},${y(p.nota).toFixed(1)}`).join(" ");
  const fim = serie.length - 1;
  return `<svg viewBox="0 0 140 26" aria-hidden="true"><polyline points="${pontos}" fill="none" stroke="var(--violeta)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(fim).toFixed(1)}" cy="${y(notas[fim]).toFixed(1)}" r="2.8" fill="var(--violeta)"/></svg>`;
}

/** Quem respondeu a pesquisa, em três partes: detrator, passivo e promotor. */
function barraDoNps(nps) {
  const parte = (n, cor, x) => `<rect x="${x}" y="11" width="${Math.max(0, n)}" height="6" rx="2" fill="${cor}"/>`;
  const de = (n) => (n / nps.total) * 136;
  const [a, b, c] = [de(nps.detratores), de(nps.passivos), de(nps.promotores)];
  return `<svg viewBox="0 0 140 26" aria-hidden="true">${parte(a - 1, "var(--perigo)", 0)}${parte(b - 1, "var(--laranja)", a + 1)}${parte(c, "#22b573", a + b + 2)}</svg>`;
}

/* ---------- os blocos ---------- */

const LUPA = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`;

const blocoDaBusca = () => `
  <div>
    <div class="busca">${LUPA}<input id="termo" type="text" placeholder="Buscar telefone, nome ou ID" spellcheck="false" autocomplete="off" aria-label="Buscar cliente" /></div>
    <div id="resultado"></div>
  </div>`;

/** O CW Reputação mudou de casa: um clique leva a extensão junto. */
function blocoDaCasaNova(config) {
  const [nova, antiga] = PLATAFORMAS;
  if (config?.base !== antiga.base || config?.ficarNoAntigo) return "";
  return `
    <div class="cartao novo">
      <div><b>O CW Reputação novo está no Lovable</b>Quer usar a extensão com ele?</div>
      <button class="acao" id="usar-novo" type="button" data-base="${escapar(nova.base)}">Usar</button>
      <button class="icone" id="agora-nao" type="button" title="Agora não" aria-label="Agora não">×</button>
    </div>`;
}

function blocoFacaAgora(dia) {
  const p = dia?.proximoPasso;
  if (!p?.titulo) {
    return `
      <div class="cartao faca">
        <span class="olho">Faça agora</span>
        <h2>Abra o Meu dia</h2>
        <p>Ele monta a fila e diz por onde começar.</p>
        <button class="acao" type="button" data-url="${escapar(daBase("/meu-dia"))}">Abrir</button>
      </div>`;
  }
  const naConversa = /wa\.me|whatsapp/i.test(p.href ?? "");
  return `
    <div class="cartao faca">
      <span class="olho${p.atrasados ? " urgente" : ""}">Faça agora</span>
      <h2>${escapar(p.titulo)}</h2>
      <p>${escapar(String(p.porque ?? "").replace(/^./, (c) => c.toUpperCase()))}.</p>
      <button class="acao" type="button" data-url="${escapar(daBase(p.href))}">${naConversa ? "Abrir a conversa" : "Abrir"}</button>
    </div>`;
}

function blocoDasNotas(dados) {
  const rep = dados.reputacao ?? {};
  const nps = dados.nps;
  const ganho = dados.meuDia?.moveANota?.[0];
  return `
    <div class="cartao notas">
      <button type="button" data-url="${escapar(daBase("/reclame-aqui"))}">
        <span class="de">Reclame Aqui</span>
        <span class="valor">${rep.indisponivel ? "—" : decimal(rep.nota)}${rep.ra1000 ? "<small>RA1000</small>" : ""}</span>
        ${linhaDaNota(dados.tendencia)}
      </button>
      <button type="button" data-url="${escapar(daBase("/nps"))}">
        <span class="de">NPS em 30 dias</span>
        <span class="valor">${nps?.total ? nps.nota : "—"}</span>
        ${nps?.total ? barraDoNps(nps) : ""}
      </button>
      ${
        ganho
          ? `<button type="button" class="move" data-url="${escapar(daBase(ganho.href))}">${escapar(ganho.titulo)} leva a nota a <em>${decimal(ganho.notaDepois)}</em></button>`
          : ""
      }
    </div>`;
}

/** O que pede atenção (no máximo três) e o que já deu certo hoje. */
function blocoDosAvisos(dados) {
  const alertas = (dados.alertas ?? []).slice(0, 3);
  const conquistas = (dados.meuDia?.conquistas ?? []).slice(0, 1);
  if (alertas.length === 0 && conquistas.length === 0) return "";
  return `
    <div class="cartao linhas">
      ${conquistas.map((c) => `<button type="button" class="aviso bom" data-url="${escapar(daBase(c.href ?? "/meu-dia"))}"><span>${escapar(c.titulo)}</span></button>`).join("")}
      ${alertas.map((a) => `<button type="button" class="aviso ${escapar(a.tom)}" data-url="${escapar(a.url)}" title="${escapar(a.detalhe)}"><span>${escapar(a.titulo)}</span></button>`).join("")}
    </div>`;
}

/* Ferramentas e Acessos: os atalhos que a gestão configurou na plataforma. */
function blocoDosAtalhos(dados) {
  const lista = (Array.isArray(dados.atalhos) ? dados.atalhos : []).slice(0, 8);
  if (lista.length === 0) return "";
  return `<div class="atalhos">${lista
    .map((a) => `<button type="button" class="botao" data-url="${escapar(a.url)}">${escapar(a.nome)}</button>`)
    .join("")}</div>`;
}

/* ---------- o vigia do Reclame Aqui ---------- */

function fraseDoVigia(e) {
  if (!e) return ["warning", "Não deu para ler o estado do vigia."];
  if (e.emCurso) return ["info", "Conferindo o Reclame Aqui…"];
  if (!e.ligado) return ["", "O vigia do Reclame Aqui está desligado."];
  if (!e.em) return ["", "O Reclame Aqui ainda não foi conferido."];
  if (!e.ok) return ["warning", String(e.erro ?? "O Reclame Aqui não respondeu.")];
  const novas = e.criadas?.length ?? 0;
  const partes = [
    novas ? plural(novas, "reclamação nova", "reclamações novas") : "",
    e.completadas ? plural(e.completadas, "atualizada", "atualizadas") : "",
  ].filter(Boolean);
  return ["bom", `Reclame Aqui conferido às ${hora(e.em)}: ${partes.join(" e ") || "nada novo"}.`];
}

async function desenharVigia(estado) {
  const bloco = document.getElementById("vigia");
  if (!bloco) return;
  const e = estado ?? (await enviar({ tipo: "vigiaEstado" }));
  const [tom, frase] = fraseDoVigia(e?.ok ? e.dados : null);
  bloco.className = `aviso parado ${tom}`;
  bloco.querySelector("span").textContent = frase;
  bloco.querySelector("button").disabled = Boolean(e?.dados?.emCurso);
}

async function conferirAgora(botao) {
  botao.disabled = true;
  document.querySelector("#vigia span").textContent = "Conferindo o Reclame Aqui…";
  const volta = await enviar({ tipo: "vigiaAgora", motivo: "manual" });
  await desenharVigia();
  if (!volta?.ok) document.querySelector("#vigia span").textContent = volta?.erro ?? "Não deu para conferir agora.";
}

/* ---------- a tela ---------- */

async function carregar() {
  const atualizar = document.getElementById("atualizar");
  atualizar.classList.add("girando");
  const [resposta, config] = await Promise.all([enviar({ tipo: "resumo" }), enviar({ tipo: "config" })]);
  atualizar.classList.remove("girando");

  if (!resposta?.ok) {
    falhar(resposta ?? {}, config?.dados);
    return;
  }

  const dados = resposta.dados;
  base = dados.aplicacao ?? config?.dados?.base ?? "";

  quem.dataset.estado = dados.usuario ? "bom" : "ruim";
  quem.textContent = dados.usuario ? dados.usuario.nome : dados.demonstracao ? "Modo demonstração" : "Entre no CW Reputação";

  conteudo.innerHTML = [
    blocoDaCasaNova(config?.dados),
    blocoDaBusca(),
    blocoFacaAgora(dados.meuDia),
    blocoDasNotas(dados),
    blocoDosAvisos(dados),
    `<div class="cartao linhas"><div class="aviso parado" id="vigia"><span>…</span><button type="button" class="botao">Conferir</button></div></div>`,
    blocoDosAtalhos(dados),
  ].join("");

  void desenharVigia();

  const campo = document.getElementById("termo");
  campo.addEventListener("keydown", (e) => e.key === "Enter" && buscar(campo.value));
  campo.focus({ preventScroll: true });
}

const O_QUE_FALTOU = {
  "sem-endereco": ["Qual CW Reputação você usa?", "Escolha uma vez, e a extensão lembra.", "Escolher", "opcoes"],
  "sem-permissao": ["Falta uma permissão", "O Chrome precisa que você libere este endereço.", "Liberar nas Opções", "opcoes"],
  lovable: ["Entre no Lovable", "Abra o CW Reputação numa aba e entre com a sua conta. Com ela aberta, a extensão trabalha sozinha.", "Abrir o CW Reputação", "base"],
  sessao: ["Entre no CW Reputação", "A extensão usa a sua sessão deste navegador.", "Entrar", "login"],
  rede: ["Sem conexão", "Não consegui falar com a plataforma agora.", "Tentar de novo", "tentar"],
};

function falhar(resposta, config) {
  quem.dataset.estado = "ruim";
  quem.textContent = "Não conectado";
  base = resposta.base ?? config?.base ?? "";
  const [titulo, frase, botao, vai] = O_QUE_FALTOU[resposta.codigo] ?? [
    "Não deu para consultar",
    resposta.erro ?? "A plataforma não respondeu.",
    "Tentar de novo",
    "tentar",
  ];
  conteudo.innerHTML = [
    blocoDaCasaNova(config),
    `<div class="cartao falha"><b>${escapar(titulo)}</b><p>${escapar(frase)}</p><button class="acao" type="button" data-vai="${escapar(vai)}">${escapar(botao)}</button></div>`,
  ].join("");
}

async function buscar(termo) {
  const alvo = document.getElementById("resultado");
  const limpo = String(termo ?? "").trim();
  if (!limpo) return;
  /* Quem chama já escapou: aqui só entra HTML montado neste arquivo. */
  const cartao = (html) => {
    const caixa = document.createElement("div");
    caixa.className = "cartao resultado";
    caixa.innerHTML = html;
    alvo.replaceChildren(caixa);
  };
  cartao("Procurando…");

  const resposta = await enviar({ tipo: "contexto", consulta: { termo: limpo }, forcar: true });
  if (!resposta?.ok) return cartao(escapar(resposta?.erro ?? "Não deu para buscar agora."));

  const dados = resposta.dados;
  const nome = dados.cliente?.nome ?? dados.nps?.cliente ?? dados.estabelecimento?.nome;
  if (!nome) return cartao(`Ninguém com "${escapar(limpo)}".`);

  const passo = dados.passos?.[0];
  const casos = (dados.casos ?? []).slice(0, 4);
  cartao(`
    <div class="nome">${escapar(nome)}</div>
    ${passo ? `<div class="passo"><b>${escapar(passo.titulo)}</b>${escapar(passo.porque)}</div>` : ""}
    ${casos
      .map((c) => `<button type="button" class="item" data-url="${escapar(c.url)}"><b>${escapar(c.titulo)}</b><span class="estado-linha" data-estado="${c.aberto ? "ruim" : ""}">${escapar(rotuloDoCaso(c))} · ${escapar(c.status)}</span></button>`)
      .join("")}`);
}

/* ---------- os cliques ---------- */

conteudo.addEventListener("click", async (e) => {
  const alvo = e.target.closest("button, [data-url]");
  if (!alvo) return;

  if (alvo.id === "usar-novo") {
    alvo.disabled = true;
    await enviar({ tipo: "salvar", parcial: { base: alvo.dataset.base } });
    conteudo.innerHTML = `<div class="espera" role="status" aria-label="Carregando"></div>`;
    return carregar();
  }
  if (alvo.id === "agora-nao") {
    await enviar({ tipo: "salvar", parcial: { ficarNoAntigo: true } });
    return alvo.closest(".novo").remove();
  }
  if (alvo.closest("#vigia")) return conferirAgora(alvo);
  if (alvo.dataset.vai === "opcoes") return chrome.runtime.openOptionsPage();
  if (alvo.dataset.vai === "base") return abrir(base);
  if (alvo.dataset.vai === "login") return abrir(`${base}/login`);
  if (alvo.dataset.vai === "tentar") return carregar();
  if (alvo.dataset.url) abrir(alvo.dataset.url);
});

document.getElementById("atualizar").addEventListener("click", carregar);
document.getElementById("abrir-opcoes").addEventListener("click", () => chrome.runtime.openOptionsPage());

document.getElementById("abrir-app").addEventListener("click", async () => {
  if (!base) base = (await enviar({ tipo: "config" }))?.dados?.base ?? "";
  abrir(base ? `${base}/meu-dia` : "");
});

/* O caso rápido (04/11/2026): a mesma janela do Alt+Shift+K, para quem não lembra do atalho. */
document.getElementById("abrir-caso-rapido").addEventListener("click", async () => {
  await enviar({ tipo: "abrirCasoRapido" });
  window.close();
});

/* O tema antes da carga: esperar o resumo para então pintar dava um clarão em quem usa o escuro. */
(async () => {
  const config = await enviar({ tipo: "config" });
  document.documentElement.dataset.tema = config?.dados?.tema ?? "claro";
  carregar();
})();
