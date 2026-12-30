/**
 * Os avisos ao abrir a conversa dizem o que importa, na ordem certa?
 *
 *   npm run check:avisos-extensao
 *
 * Fase 17. O painel da extensão abre com até quatro linhas do que pede
 * cuidado com o contato: prazo estourado, risco, detrator do NPS,
 * reincidência, reclamação sem solução. A regra (`P.avisosDoContato`)
 * roda aqui dentro de uma página de mentira, só com o que ela usa.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

import { criarIndice } from "../lib/models/sugestaoPorTexto";
import { tendenciaDoHumor } from "../lib/services/motorProprio";
import { avisosDaConversa, dadosDaConversa, humorDoCabecalho, oQueCompletar } from "../lib/services/sinaisDaConversa";

let falhas = 0;
function conferir(titulo: string, obtido: unknown, esperado: unknown) {
  const ok = JSON.stringify(obtido) === JSON.stringify(esperado);
  if (!ok) falhas += 1;
  console.log(`  ${ok ? "ok   " : "FALHA"} ${titulo.padEnd(58)} ${JSON.stringify(obtido)?.slice(0, 60)}`);
  if (!ok) console.log(`        ${"esperado".padEnd(58)} ${JSON.stringify(esperado)?.slice(0, 60)}`);
}

const P: Record<string, unknown> = {};
/* Sem o ID da página, o rótulo é o protocolo — a mesma régua de `nucleo.js` (16/11/2026). */
const rotuloDoCaso = (c: { idRa?: string; protocolo?: string }) => (c?.idRa ? `ID ${c.idRa}` : String(c?.protocolo ?? ""));
const plural = (n: number, um: string, varios: string) => (Math.abs(n) === 1 ? um : varios);
const janela = { CWReputacao: { escapar: (t: string) => t, rotuloDoCaso, plural }, __cwPainel: P };
runInNewContext(readFileSync(resolve(__dirname, "../extensao/conteudo/painel-contato.js"), "utf8"), {
  window: janela,
  /* O painel ouve cliques no documento (copiar a mensagem do momento, 1.103). */
  document: { addEventListener: () => {} },
  chrome: undefined,
  console,
});

type Aviso = { tom: string; texto: string };
const avisos = P.avisosDoContato as (dados: unknown, agora?: number) => Aviso[];

/* 1.125: a pergunta ao assistente responde no próprio painel, e não mais numa aba nova. */
const fonteDoPainel = readFileSync(resolve(__dirname, "../extensao/conteudo/painel-contato.js"), "utf8");
const fonteDaBase = readFileSync(resolve(__dirname, "../extensao/conteudo/painel-base.js"), "utf8");
const fonteDoWorker = readFileSync(resolve(__dirname, "../extensao/fundo/service-worker.js"), "utf8");
conferir("o painel pergunta ao assistente ali mesmo", typeof P.perguntarAoAssistente, "function");
conferir("e não abre mais a página do assistente numa aba", fonteDoPainel.includes("/assistente?pergunta="), false);
conferir("o clique e o Enter chegam à pergunta", fonteDaBase.includes('acao === "perguntar-assistente"') && fonteDaBase.includes('"pergunta-assistente-campo"'), true);
conferir("o worker leva a pergunta à rota do assistente", /assistente: "\/api\/extensao\/assistente"/.test(fonteDoWorker) && fonteDoWorker.includes('mensagem?.tipo === "perguntarAoAssistente"'), true);

/* 1.127: o caso se edita na aba Caso, sem ir à plataforma — e manda o retrato carregado, para o servidor recusar conflito. */
conferir("o painel tem a aba Caso", /\{ id: "caso", nome: "Caso" \}/.test(fonteDoPainel), true);
conferir("e as funções de abrir, salvar e trocar a subcategoria", [typeof P.carregarEdicaoDoCaso, typeof P.salvarEdicaoDoCaso, typeof P.atualizarSubcategorias], ["function", "function", "function"]);
conferir("salvar manda o retrato carregado (conflito)", fonteDoPainel.includes('tipo: "salvarEdicaoDoCaso", protocolo: c.protocolo, mudancas, antes: c'), true);
conferir("o worker lê e grava pela rota de edição", /editarCaso: "\/api\/extensao\/editar-caso"/.test(fonteDoWorker) && fonteDoWorker.includes("antes: mensagem.antes"), true);
conferir("o clique de salvar e a troca de categoria chegam ao painel", fonteDaBase.includes('acao === "salvar-edicao-caso"') && fonteDaBase.includes('campoCaso === "categoria"'), true);

/* 1.128: o copiloto pede à IA só quando a última mensagem é nova e do cliente, e só com a aba à vista. */
conferir("o painel tem o copiloto", typeof P.pedirCopiloto, "function");
conferir("sozinho, só com mensagem nova do cliente", fonteDoPainel.includes('if (!forcar && (chave === copiloto.chave || ultima.de !== "cliente"))'), true);
conferir("e só com a aba à vista", fonteDoPainel.includes('if (document.visibilityState === "visible") P.pedirCopiloto(false);'), true);
conferir("o worker leva a conversa à rota do copiloto", /copiloto: "\/api\/extensao\/copiloto"/.test(fonteDoWorker) && fonteDoWorker.includes('mensagem?.tipo === "copiloto"'), true);
conferir("sugerir de novo chega ao painel", fonteDaBase.includes('acao === "copiloto-de-novo"'), true);
const textos = (d: unknown, agora?: number) => avisos(d, agora).map((a) => a.texto);

const agora = new Date("2026-09-18T12:00:00-03:00").getTime();
const cliente = (c: Record<string, unknown> = {}) => ({ nome: "Ana", total: 1, abertos: 1, naoResolvidos: 0, risco: false, ...c });

console.log("\n  AVISOS AO ABRIR A CONVERSA\n");

conferir("sem cliente, nada", avisos({}), []);
conferir("cliente tranquilo, nada", avisos({ cliente: cliente(), casos: [{ aberto: true, protocolo: "RA-1", sla: { situacao: "ok" } }] }), []);
conferir("prazo estourado", textos({ cliente: cliente(), casos: [{ aberto: true, protocolo: "RA-1", sla: { situacao: "estourado" } }] }), ["Prazo estourado em RA-1"]);
conferir("caso fechado não conta prazo", textos({ cliente: cliente(), casos: [{ aberto: false, protocolo: "RA-1", sla: { situacao: "estourado" } }] }), []);
conferir("prazo perto de vencer traz o rótulo", textos({ cliente: cliente(), casos: [{ aberto: true, protocolo: "RA-2", sla: { situacao: "atencao", rotulo: "vence em 2h" } }] }), ["RA-2: vence em 2h"]);
conferir("reincidente", textos({ cliente: cliente({ total: 2 }) }), ["Já reclamou 2 vezes"]);
conferir(
  "detrator do NPS com os dias",
  textos({ cliente: cliente(), nps: { nota: 3, encerrado: false, respondidoEm: "2026-09-15T12:00:00-03:00" } }, agora),
  ["Detrator do NPS (nota 3) há 3 dias"]
);
conferir("NPS encerrado não avisa", textos({ cliente: cliente(), nps: { nota: 3, encerrado: true } }), []);
conferir("promotor não avisa", textos({ cliente: cliente(), nps: { nota: 9, encerrado: false } }), []);
conferir("sem solução, no singular", textos({ cliente: cliente({ naoResolvidos: 1 }) }), ["1 reclamação terminou sem solução"]);

const tudo = avisos(
  {
    cliente: cliente({ total: 4, naoResolvidos: 2, risco: true }),
    casos: [{ aberto: true, protocolo: "RA-9", sla: { situacao: "estourado" } }],
    nps: { nota: 2, encerrado: false, respondidoEm: "2026-09-18T08:00:00-03:00" },
  },
  agora
);
conferir("no máximo quatro", tudo.length, 4);
conferir("o grave vem primeiro", tudo.map((a) => a.tom), ["perigo", "perigo", "perigo", "atencao"]);
conferir("detrator de hoje", tudo[2].texto, "Detrator do NPS (nota 2), respondeu hoje");

const estilo = readFileSync(resolve(__dirname, "../extensao/conteudo/estilo.js"), "utf8");
const painel = readFileSync(resolve(__dirname, "../extensao/conteudo/painel-contato.js"), "utf8");
const posAvisos = painel.indexOf("partes.push(blocoAvisos(P.avisosDoContato(dados), true));");
conferir(
  "os avisos ficam fixos, e o resumo na aba Agora",
  posAvisos > 0 && posAvisos < painel.indexOf("abas.agora.push(P.blocoResumo());"),
  true
);
conferir("e o estilo existe", estilo.includes(".avisos-contato li.perigo"), true);

/* ---------- os sinais que só a conversa dá (servidor) ---------- */

console.log("\n  SINAIS DA CONVERSA\n");

const cli = (texto: string) => ({ de: "cliente" as const, texto });
const nos = (texto: string) => ({ de: "nos" as const, texto });

conferir("poucas mensagens, sem tendência", tendenciaDoHumor([cli("oi"), cli("tudo certo?")]), null);
const piorou = [cli("oi, bom dia"), cli("obrigado pela ajuda"), cli("funcionou, valeu"), nos("que bom!"), cli("de novo não funciona"), cli("absurdo, péssimo"), cli("vou cancelar")];
conferir("o humor piorou", avisosDaConversa(piorou, null).map((a) => a.texto), ["O humor piorou nas últimas mensagens"]);
const melhorou = [cli("não funciona"), cli("absurdo"), cli("péssimo atendimento"), cli("agora funcionou"), cli("obrigado"), cli("valeu, resolveu")];
conferir("o humor melhorou", avisosDaConversa(melhorou, null).map((a) => a.texto), ["O humor melhorou nas últimas mensagens"]);

const relato = "Fiz o pedido pelo cardápio digital na sexta, o pagamento via pix foi aprovado mas o pedido nunca chegou na cozinha do restaurante e ninguém do suporte respondeu no chat";
const indice = criarIndice([
  { id: "1", referencia: "RA-COLADO", texto: relato, rotulo: "" },
  { id: "2", referencia: "RA-OUTRO", texto: "A impressora térmica não imprime as comandas depois da atualização do aplicativo no tablet", rotulo: "" },
  { id: "3", referencia: "RA-TERCEIRO", texto: "Cobrança duplicada na mensalidade do plano, pedi estorno e não fizeram", rotulo: "" },
]);
conferir(
  "relato colado é a mesma reclamação",
  avisosDaConversa([cli(relato)], indice).map((a) => a.texto.replace(/\(\d+%\)/, "(%)")),
  ["A mensagem é a mesma da reclamação RA-COLADO (%)"]
);
conferir("texto curto não compara", avisosDaConversa([cli("o pedido não chegou")], indice), []);
conferir(
  "assunto parecido não vira aviso de reclamação colada",
  avisosDaConversa([cli("Bom dia, minha impressora parou de imprimir as comandas do salão desde ontem à noite, já reiniciei tudo")], indice).some((a) =>
    a.texto.startsWith("A mensagem é a mesma")
  ),
  false
);

const rota = readFileSync(resolve(__dirname, "../app/api/extensao/sinais/route.ts"), "utf8");
const sw = readFileSync(resolve(__dirname, "../extensao/fundo/service-worker.js"), "utf8");
conferir("a rota exige sessão", rota.includes("semSessao(request)"), true);
conferir("o service worker conhece o caminho", sw.includes('sinais: "/api/extensao/sinais"') && sw.includes("sinaisDaConversa"), true);
conferir("o painel pede os sinais com cadastro, sem cadastro e só reconhecido", (painel.match(/P\.pedirSinaisDaConversa\(\);/g) ?? []).length, 3);

/* ---------- completar o cadastro pela conversa ---------- */

console.log("\n  COMPLETAR PELA CONVERSA\n");

const conversa = [
  nos("Pode me mandar o e-mail da conta? O nosso é suporte@cardapioweb.com, (11) 4000-1234"),
  cli("claro, é Maria.Souza@Exemplo.com.br"),
  cli("meu cpf 529.982.247-25 e o celular (48) 99909-5712"),
];
conferir("e-mail, CPF e telefone do cliente", dadosDaConversa(conversa), { email: "maria.souza@exemplo.com.br", documento: "52998224725", telefone: "48999095712" });
conferir("o que nós escrevemos não conta", dadosDaConversa([nos("suporte@cardapioweb.com, (11) 4000-1234")]), {});
conferir("o número da página vale mais que o digitado", dadosDaConversa(conversa, "5511987654321").telefone, "11987654321");
conferir("CPF com dígito errado não é documento", dadosDaConversa([cli("cpf 529.982.247-24")]).documento, undefined);
conferir("CNPJ válido entra", dadosDaConversa([cli("o cnpj da loja é 11.222.333/0001-81")]).documento, "11222333000181");
conferir("CNPJ com dígito errado não entra", dadosDaConversa([cli("o cnpj da loja é 11.222.333/0001-82")]).documento, undefined);
conferir(
  "só o que falta no caso",
  oQueCompletar({ email: "ja@tem.com", phone: null, document: null }, dadosDaConversa(conversa)).map((c) => c.campo),
  ["telefone", "documento"]
);
conferir("caso completo, nada a sugerir", oQueCompletar({ email: "a@b.com", phone: "48999095712", document: "52998224725" }, dadosDaConversa(conversa)), []);

const rotaCompletar = readFileSync(resolve(__dirname, "../app/api/extensao/completar-pela-conversa/route.ts"), "utf8");
const base = readFileSync(resolve(__dirname, "../extensao/conteudo/painel-base.js"), "utf8");
conferir("gravar exige quem pode escrever", rotaCompletar.includes('usuario.papel === "LEITURA"') && rotaCompletar.includes("completarContato("), true);
conferir("o botão chega ao painel", base.includes('acao === "completar-conversa"') && sw.includes("completarPelaConversa"), true);
conferir("só diz gravado quando o servidor gravou", /completou\.length > 0\) \{\s*sinais\.completar = null;/.test(painel), true);

/* ---------- cabeçalho do cliente ---------- */

console.log("\n  CABEÇALHO DO CLIENTE\n");

const cabecalho = P.blocoCabecalho as (dados: unknown, tom: string, rotulo: string) => string;
const html = cabecalho(
  {
    cliente: cliente(),
    estabelecimento: { nome: "Pizzaria Bella" },
    casos: [
      { aberto: true, canal: "Reclame Aqui" },
      { aberto: true, canal: "Reclame Aqui" },
      { aberto: false, canal: "Reclame Aqui" },
      { aberto: true, canal: "Instagram" },
    ],
    nps: { nota: 4, encerrado: false },
  },
  "ok",
  "confirmado"
);
const chips = [...html.matchAll(/<span class="frente-chip[^"]*">([^<]+)<\/span>/g)].map((m) => m[1]);
conferir("frentes abertas: RA, Redes e NPS", chips, ["Reclame Aqui · 2 abertos", "Redes · 1 aberto", "NPS 4 · ciclo aberto"]);
conferir("a conta aparece", html.includes('<div class="cab-conta">Pizzaria Bella</div>'), true);
conferir("detrator em destaque", html.includes('frente-chip perigo">NPS 4'), true);
conferir("o termômetro nasce escondido", html.includes('<span class="termometro" hidden></span>'), true);
conferir(
  "nada aberto diz isso",
  [...cabecalho({ cliente: cliente(), casos: [] }, "ok", "x").matchAll(/frente-chip[^"]*">([^<]+)</g)].map((m) => m[1]),
  ["nada aberto"]
);

conferir("humor com uma mensagem só: nada", humorDoCabecalho([cli("oi")]), null);
conferir("humor de agora, sem tendência com poucas", humorDoCabecalho([cli("absurdo"), cli("péssimo, vou cancelar")]), { agora: 1, tendencia: null });
conferir("humor piorando", humorDoCabecalho(piorou)?.tendencia, "piorando");
conferir("humor melhorando", humorDoCabecalho(melhorou)?.tendencia, "melhorando");

/* ---------- identifica pela conversa ---------- */

console.log("\n  IDENTIFICA PELA CONVERSA\n");

type Ids = { email?: string; documento?: string; protocolo?: string; telefone?: string };
const ids = P.identificadoresDaConversa as (m: unknown[]) => Ids;

conferir("CPF com pontos e traço", ids([cli("meu cpf é 529.982.247-25")]).documento, "52998224725");
conferir("CNPJ sem pontuação", ids([cli("cnpj 11222333000181")]).documento, "11222333000181");
conferir("CNPJ formatado", ids([cli("CNPJ: 11.222.333/0001-81")]).documento, "11222333000181");
conferir("CPF com dígito errado fica de fora", ids([cli("cpf 529.982.247-24")]).documento, undefined);
conferir("celular não vira CPF", ids([cli("me liga no (48) 99909-5712")]).documento, undefined);
conferir("e-mail e protocolo do RA", ids([cli("abri o RA-vqem0oQy3I1TOBBN, meu e-mail é Ana@Loja.com.br")]), { email: "ana@loja.com.br", protocolo: "RA-vqem0oQy3I1TOBBN" });
conferir("o que nós escrevemos não identifica", ids([nos("escreva para suporte@cardapioweb.com, protocolo RA-abc123def")]), {});
conferir("telefone digitado com DDD", ids([cli("pode me chamar no (48) 99909-5712")]).telefone, "48999095712");
conferir("CPF não vira telefone", ids([cli("cpf 52998224725")]).telefone, undefined);
conferir("número curto não é telefone", ids([cli("pedido 12345678")]).telefone, undefined);

/* A busca refeita pela conversa, e o reforço que não some quando o site reenvia o contexto. */
const Pm = P as Record<string, unknown> & { consulta?: Record<string, string>; chaveConsulta?: string };
Pm.lerConversa = () => ({ mensagens: [cli("oi, preciso de ajuda"), cli("meu cpf 529.982.247-25")] });
const definir = P.definirContexto as (c: unknown) => void;
const tentar = P.tentarPelaConversa as () => boolean;
definir({ telefone: "48999095712", nome: "Ana" });
const chaveFraca = Pm.chaveConsulta;
conferir("sem nada achado, tenta pelo CPF escrito", tentar(), true);
conferir("a busca leva o documento", [Pm.consulta?.documento, Pm.consulta?.pelaConversa], ["52998224725", "CPF/CNPJ"]);
const chaveForte = Pm.chaveConsulta;
conferir("e é outra busca", chaveForte !== chaveFraca, true);
definir({ telefone: "48999095712", nome: "Ana" });
conferir("o site reenvia o mesmo contexto: o reforço continua", [Pm.chaveConsulta === chaveForte, Pm.consulta?.documento], [true, "52998224725"]);
conferir("não tenta de novo (sem ida e volta)", tentar(), false);
Pm.lerConversa = () => ({ mensagens: [cli("oi"), cli("tudo bem?")] });
definir({ telefone: "11999990000", nome: "Bia" });
conferir("conversa sem identificador: não refaz a busca", tentar(), false);

/* ---------- as quatro abas ---------- */

console.log("\n  AS CINCO ABAS (a Caso desde a 1.127)\n");

type Abas = Record<"agora" | "dossie" | "responder" | "historico", string[]>;
const blocoAbas = P.blocoAbas as (abas: Abas, dados: unknown) => string;
const abasHtml = blocoAbas(
  { agora: ["<div>resumo</div>"], dossie: ["<div>dossie</div>"], responder: [""], historico: ["<div>casos</div>"] },
  { totalCasos: 3, macros: [] }
);
const botoesDasAbas = [...abasHtml.matchAll(/data-aba="([a-z]+)"\s+aria-selected="(true|false)"(?: title="[^"]*")?>([^<]+)/g)].map((m) => `${m[1]}:${m[2]}`);
conferir("cinco abas, a primeira é Agora", botoesDasAbas, ["agora:true", "responder:false", "historico:false", "dossie:false", "caso:false"]);
conferir("só a aba ativa aparece", [...abasHtml.matchAll(/data-aba="([a-z]+)"( hidden)?>/g)].map((m) => `${m[1]}${m[2] ? ":oculta" : ""}`), ["agora", "responder:oculta", "historico:oculta", "dossie:oculta", "caso:oculta"]);
conferir("aba que não veio no objeto (a Caso sem caso) não derruba o painel", abasHtml.includes("Este contato não tem caso."), true);
conferir("Histórico conta as reclamações, na dica (30/12/2026)", /title="3 reclamações">Histórico</.test(abasHtml), true);
conferir("aba vazia explica o que falta", abasHtml.includes("Sem texto aprovado para este caso"), true);
Pm.abaDoContato = "historico";
conferir("a aba escolhida vale no redesenho", /data-aba="historico"\s+aria-selected="true"/.test(blocoAbas({ agora: [], dossie: [], responder: [], historico: [] }, {})), true);
definir({ telefone: "11900000000", nome: "Contato Novo" });
conferir("contato novo volta para Agora", Pm.abaDoContato, "agora");
conferir("o clique troca a aba no painel", base.includes('acao === "aba-contato"') && painel.includes("partes.push(P.blocoAbas(abas, dados));"), true);

/* ---------- guardar sozinho (Fase 18) ---------- */

async function guardarSozinho() {

  console.log("\n  GUARDAR SOZINHO\n");

  const gravacoes: string[][] = [];
  const salvos: unknown[] = [];
  (janela.CWReputacao as Record<string, unknown>).enviar = async (m: { tipo: string; corpo?: { mensagens: { id: string }[] }; parcial?: unknown }) => {
    if (m.tipo === "guardarConversa") {
      gravacoes.push(m.corpo!.mensagens.map((x) => x.id));
      return { ok: true, dados: { id: "conv", novas: m.corpo!.mensagens.length } };
    }
    if (m.tipo === "salvar") salvos.push(m.parcial);
    return { ok: true, dados: {} };
  };

  const conversaViva = [
    { id: "m1", de: "cliente", texto: "oi" },
    { id: "m2", de: "nos", texto: "olá" },
  ];
  Pm.lerConversa = () => ({ mensagens: conversaViva });
  definir({ telefone: "5548999095712", nome: "Ana" });
  Object.assign(Pm, { aberto: true, vista: "contato", config: {}, ultimoDado: { cliente: cliente(), casos: [{ aberto: true, protocolo: "RA-1" }] } });

  const pode = P.podeGuardarSozinho as (d?: unknown) => boolean;
  const guardar = P.guardarSozinho as () => Promise<void>;
  const pausar = P.alternarPausaDeGuardar as () => void;

  conferir("com caso aberto e telefone, guarda sozinho", pode(), true);
  /* 1.35: contato conhecido guarda mesmo sem nada aberto; o desconhecido fica no botão. */
  conferir("conhecido, mesmo sem nada aberto, guarda sozinho (1.35)", pode({ cliente: cliente(), casos: [{ aberto: false }] }), true);
  conferir("desconhecido fica no botão com confirmação", pode({ cliente: null, nps: null, estabelecimento: null, casos: [] }), false);
  conferir("NPS aberto também conta", pode({ cliente: cliente(), casos: [], nps: { encerrado: false } }), true);

  await guardar();
  await guardar();
  conferir("a primeira leva o que está na tela; sem novidade, nada", gravacoes, [["m1", "m2"]]);
  conversaViva.push({ id: "m3", de: "cliente", texto: "e aí?" });
  await guardar();
  conferir("depois, só a mensagem nova", gravacoes.at(-1), ["m3"]);

  pausar();
  conversaViva.push({ id: "m4", de: "cliente", texto: "alô" });
  await guardar();
  conferir("pausado, não guarda", gravacoes.length, 2);
  conferir("a pausa é por conversa e fica gravada", Object.keys((salvos[0] as { guardarPausado: object }).guardarPausado), ["99095712"]);
  pausar();
  await new Promise((r) => setTimeout(r, 10));
  conferir("retomar guarda o que ficou", gravacoes.at(-1), ["m4"]);

  Pm.aberto = false;
  conversaViva.push({ id: "m5", de: "cliente", texto: "..." });
  await guardar();
  /* 1.35: o painel fechado também guarda — era o que fazia o salvamento quase nunca acontecer. */
  conferir("painel fechado também guarda (1.35)", gravacoes.length, 4);
}

guardarSozinho().then(() => {
  console.log(falhas === 0 ? "\n  O painel abre dizendo o que pede cuidado.\n" : `\n  ${falhas} ponto(s) a corrigir.\n`);
  process.exit(falhas === 0 ? 0 : 1);
});
