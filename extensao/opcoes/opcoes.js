import { gravarConfig, lerConfig, normalizarBase, padraoDeOrigem, PLATAFORMAS } from "../comum/config.js";

/**
 * As Opções (refeitas em 30/12/2026).
 *
 * A primeira pergunta é qual CW Reputação a pessoa usa: um clique, e a tela
 * já diz se está conectada e, quando não está, o que falta. Antes era um
 * campo de endereço para digitar e dois botões. O resto são interruptores,
 * uma frase cada, e cada um se guarda no clique.
 */
const $ = (id) => document.getElementById(id);
const campoBase = $("base");
const aviso = $("aviso");

const caixas = {
  autoAbrir: $("autoAbrir"),
  empurrar: $("empurrar"),
  contador: $("contador"),
  aviso: $("aviso-diario"),
  lembretes: $("lembretes"),
  prazos: $("prazos"),
  etiquetasLista: $("etiquetasLista"),
  revisaoDaMensagem: $("revisaoDaMensagem"),
  cartaoNoWhatsapp: $("cartaoNoWhatsapp"),
  esperaNoMeuDia: $("esperaNoMeuDia"),
  completarSozinho: $("completarSozinho"),
  vigia: $("vigia"),
  iaDoDia: $("iaDoDia"),
};

let apagar = 0;
function mostrar(texto, tipo = "ok") {
  aviso.textContent = texto;
  aviso.className = `mostrar ${tipo}`;
  clearTimeout(apagar);
  apagar = setTimeout(() => (aviso.className = tipo), 2600);
}

const enviar = (mensagem) =>
  new Promise((ok) =>
    chrome.runtime.sendMessage(mensagem, (r) => {
      const falha = chrome.runtime.lastError;
      ok(falha ? { ok: false, erro: falha.message } : r);
    })
  );

/* ---------- tema ---------- */

const botoesTema = [...document.querySelectorAll("[data-tema]")].filter((b) => b.tagName === "BUTTON");

function aplicarTema(tema) {
  const valor = ["auto", "claro", "escuro"].includes(tema) ? tema : "claro";
  document.documentElement.dataset.tema = valor;
  for (const b of botoesTema) b.setAttribute("aria-pressed", String(b.dataset.tema === valor));
}

for (const b of botoesTema) {
  b.addEventListener("click", async () => {
    aplicarTema(b.dataset.tema);
    await gravarConfig({ tema: b.dataset.tema });
    mostrar("Tema guardado.");
  });
}

/* ---------- qual CW Reputação ---------- */

function desenharCasas(base, digitando = false) {
  const conhecida = PLATAFORMAS.find((p) => p.base === base);
  const outra = digitando || (base && !conhecida);
  $("casas").innerHTML = "";
  const itens = [...PLATAFORMAS, { id: "outro", nome: "Outro endereço", detalhe: outra && !digitando ? base : "O app publicado, por exemplo.", base: "" }];
  for (const p of itens) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "casa";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(p.id === "outro" ? Boolean(outra) : !outra && p.base === base));
    const nome = document.createElement("b");
    nome.textContent = p.nome;
    const detalhe = document.createElement("span");
    detalhe.textContent = p.detalhe;
    b.append(nome, detalhe);
    b.addEventListener("click", () => {
      if (p.id !== "outro") return usar(p.base);
      desenharCasas(base, true);
      campoBase.focus();
    });
    $("casas").append(b);
  }
  $("outro").hidden = !outra;
}

/**
 * O pedido de permissão só funciona dentro de um clique. Os dois endereços
 * conhecidos já estão no manifesto, e o Chrome não pergunta nada.
 */
async function usar(valor) {
  const base = normalizarBase(valor);
  if (!base) return mostrar("Este endereço não parece certo.", "erro");
  campoBase.value = base;
  const concedida = await chrome.permissions.request({ origins: [padraoDeOrigem(base)] });
  if (!concedida) return mostrar("Sem a permissão, a extensão não fala com esse endereço.", "erro");
  await gravarConfig({ base, ficarNoAntigo: true });
  desenharCasas(base);
  await testar();
}

$("salvar").addEventListener("click", () => usar(campoBase.value));
campoBase.addEventListener("keydown", (e) => e.key === "Enter" && usar(campoBase.value));

/* ---------- está conectada? ---------- */

const O_QUE_FAZER = {
  lovable: ["Falta entrar no Lovable", "Abra o CW Reputação numa aba e entre com a sua conta. Com ela aberta, a extensão trabalha sozinha.", "Abrir", ""],
  sessao: ["Falta entrar no CW Reputação", "A extensão usa a sua sessão deste navegador.", "Entrar", "/login"],
  versao: ["A plataforma é mais antiga que a extensão", "Ela se acerta quando a versão nova entrar no ar.", "", ""],
  rede: ["Sem conexão com a plataforma", "Confira a internet e teste de novo.", "", ""],
};

function dizer(estado, titulo, frase, botao = "", url = "") {
  const caixa = $("ligacao");
  caixa.dataset.estado = estado;
  const b = document.createElement("b");
  b.textContent = titulo;
  const s = document.createElement("span");
  s.textContent = frase;
  $("ligacao-texto").replaceChildren(b, s);
  $("resolver").hidden = !botao;
  $("resolver").textContent = botao;
  $("resolver").onclick = () => chrome.tabs.create({ url });
}

async function testar() {
  dizer("", "Conferindo…", "");
  const base = normalizarBase((await lerConfig()).base);
  const r = await enviar({ tipo: "sessao" });
  if (!r?.ok) {
    const [titulo, frase, botao, caminho] = O_QUE_FAZER[r?.codigo] ?? ["Não deu para conectar", r?.erro ?? "Teste de novo.", "", ""];
    return dizer("ruim", titulo, frase, botao, base + caminho);
  }
  const pessoa = r.dados?.usuario;
  if (pessoa) return dizer("bom", `Conectada como ${pessoa.nome}`, base.replace(/^https?:\/\//, ""));
  if (r.dados?.demonstracao) return dizer("bom", "Conectada, em modo demonstração", "Sem banco: os dados são de exemplo.");
  const [titulo, frase, botao, caminho] = O_QUE_FAZER.sessao;
  return dizer("ruim", titulo, frase, botao, base + caminho);
}

$("testar").addEventListener("click", testar);
/* Entrou na outra aba e voltou: a tela confere sozinha. */
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && $("ligacao").dataset.estado === "ruim") testar();
});

/* ---------- os interruptores ---------- */

const LIGADO_SEM_ESCOLHA = new Set(["empurrar", "prazos", "etiquetasLista", "revisaoDaMensagem", "cartaoNoWhatsapp", "esperaNoMeuDia", "completarSozinho", "vigia", "iaDoDia"]);

for (const [chave, caixa] of Object.entries(caixas)) {
  caixa.addEventListener("change", async () => {
    await gravarConfig({ [chave]: caixa.checked });
    mostrar(caixa.checked ? "Ligado." : "Desligado.");
  });
}

(async () => {
  const config = await lerConfig();
  aplicarTema(config.tema);
  const base = normalizarBase(config.base);
  campoBase.value = PLATAFORMAS.some((p) => p.base === base) ? "" : base;
  desenharCasas(base);
  for (const [chave, caixa] of Object.entries(caixas)) {
    caixa.checked = LIGADO_SEM_ESCOLHA.has(chave) ? config[chave] !== false : Boolean(config[chave]);
  }
  $("versao").textContent = `Versão ${chrome.runtime.getManifest().version}`;
  await testar();
})();
