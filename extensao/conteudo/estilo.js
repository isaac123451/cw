/**
 * Estilo do painel, como texto.
 *
 * Vai para dentro de um Shadow DOM em `painel.js`. Folha injetada na
 * página não serviria: o CSS do WhatsApp Web é agressivo e reescreveria
 * metade disto — e o contrário também vale, um seletor nosso vazando
 * quebraria a tela de quem está trabalhando.
 *
 * **Fonte.** `all: initial` no host zera também a tipografia, e o que
 * sobrava era a fonte padrão do sistema em corpo pequeno — legível de
 * má vontade. Agora o painel usa a **Geist**, a mesma da aplicação,
 * empacotada em um único arquivo variável de 69 kB que cobre todos os
 * pesos. Quem registra a família é `nucleo.js`, porque `@font-face`
 * declarado dentro de um Shadow DOM é ignorado pelo Chrome — a regra
 * precisa existir no documento.
 *
 * **Tema.** Três estados, e não dois: `auto` segue o sistema, `claro` e
 * `escuro` mandam. Por isso as cores escuras aparecem duas vezes — uma
 * sob `prefers-color-scheme` restrita ao `auto`, outra no seletor
 * explícito. Sem essa separação, escolher "claro" num sistema escuro
 * não teria efeito nenhum.
 *
 * As cores são as da marca, as mesmas da plataforma (30/12/2026): violeta
 * `#A543FA` e o tom de botão `#7420C4`, o roxo escuro `#59327A` só no
 * rosto do Cardapinho e o laranja `#F9A11B` no que pede atenção. O fundo é
 * claro: a cor aparece no que se clica, e não numa faixa inteira.
 */
(() => {
  const CW = window.CWReputacao;

  if (!CW || CW.CSS) return;

  /** Repetido nos dois seletores de tema escuro. */
  const ESCURO = `
  --roxo: #8d2be6;
  --roxo-forte: #a543fa;
  --violeta: #c893ff;
  --lilas: #2c2040;
  --tela: #131218;
  --fundo: #1a1920;
  --superficie: #211f29;
  --elevado: #24222d;
  --borda: #34313f;
  --texto: #f3f1f7;
  --suave: #cbc7d6;
  --fraco: #9d98ab;
  --perigo: #ff8894;
  --atencao: #f0b44a;
  --ok: #4fcf93;
  --sombra: 0 18px 48px rgba(0, 0, 0, .55);
  --sombra-leve: 0 1px 2px rgba(0, 0, 0, .3);
  color-scheme: dark;
`;

  /**
   * Cores e tipografia, sem posicionamento nenhum.
   *
   * Extraído de dentro de `.raiz` para o atalho de respostas poder
   * usar a mesma paleta sem herdar o posicionamento do painel — ele
   * mora **dentro** do rodapé do WhatsApp, e `position: fixed;
   * inset: 0` ali cobriria a tela inteira.
   *
   * A interpolação devolve o mesmo texto que estava escrito à mão
   * antes, então o CSS do painel não mudou uma vírgula.
   */
  const CORES = `
  /* ---- marca ---- */
  --roxo: #7420c4;
  --roxo-forte: #5d1b9c;
  --violeta: #7420c4;
  --brilho: #a543fa;
  --laranja: #f9a11b;
  --lilas: #f4ecfe;

  /* ---- claro (padrão) ---- */
  /* Calendário, lista e barra de rolagem nativos seguem o tema do painel, não o da página. */
  color-scheme: light;
  --tela: #faf8fc;
  --fundo: #ffffff;
  --superficie: #f8f5fb;
  --elevado: #ffffff;
  --borda: #e8e3ef;
  --texto: #1d1626;
  --suave: #4c4558;
  --fraco: #746d80;
  --perigo: #be123c;
  --atencao: #9a5b00;
  --ok: #0f7a4d;
  --sombra: 0 18px 48px rgba(45, 25, 75, .16);
  --sombra-leve: 0 1px 2px rgba(45, 25, 75, .05), 0 1px 1px rgba(45, 25, 75, .03);

  /* ---- movimento: uma curva só, a da plataforma ---- */
  --curva: cubic-bezier(.22, 1, .36, 1);

  /* ---- tipografia ---- */
  --fonte: "CW Geist", ui-sans-serif, -apple-system,
    BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI",
    Roboto, Helvetica, Arial, sans-serif;
`;

  CW.CSS = `
:host {
  all: initial;
}

* {
  box-sizing: border-box;
}

[hidden] { display: none !important; }

.raiz {
${CORES}

  /**
   * A viewport inteira, e não uma faixa na direita.
   *
   * Era \`inset: 0 0 0 auto\`, que com os dois filhos absolutos deixa a
   * raiz com **largura zero**, colada na borda direita. Enquanto tudo
   * é ancorado ninguém percebe: \`.gatilho\` e \`.gaveta\` se posicionam
   * por \`right\`, e right:0 de uma caixa de largura zero na borda dá no
   * mesmo lugar.
   *
   * A janela solta usa \`left\`, e aí a conta desanda: arrastar grava a
   * posição em coordenada de tela (x = 900 numa janela de 1280), a
   * gaveta passa a se posicionar a 900px **da borda direita** e vai
   * parar em 2180 — fora da tela. E como \`.gaveta.solta:not(.aberta)\`
   * some por completo, o efeito era o painel sumir para sempre: o
   * botão continuava abrindo uma gaveta que ninguém via, em qualquer
   * site, porque a posição fica no \`storage.sync\`. Era o "de nada a
   * extensão não abre mais, só reinstalando".
   *
   * Com a raiz cobrindo a viewport, coordenada de dentro é coordenada
   * de tela. Ela não atrapalha a página: \`pointer-events: none\`, e só
   * os filhos voltam a receber clique.
   */
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  pointer-events: none;

  font-family: var(--fonte);
  font-size: 13.5px;
  line-height: 1.5;
  font-weight: 400;
  color: var(--texto);
  font-synthesis-weight: none;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}

/* Sistema escuro, e o painel deixado no automático. */
@media (prefers-color-scheme: dark) {
  .raiz[data-tema="auto"] { ${ESCURO} }
}

/* Escolha explícita vence o sistema, nos dois sentidos. */
.raiz[data-tema="escuro"] { ${ESCURO} }

/* Números em largura fixa: sem isto os contadores dançam ao atualizar. */
.numero b,
.sub,
.selo {
  font-variant-numeric: tabular-nums;
}

/* ---------- botão flutuante ---------- */

.gatilho {
  position: absolute;
  right: 18px;
  bottom: 24px;
  width: 48px;
  height: 48px;
  padding: 0;
  border: none;
  border-radius: 16px;
  background: #59327a;
  box-shadow: 0 10px 26px -8px rgba(89, 50, 122, .55), 0 0 0 2px #fff;
  cursor: pointer;
  pointer-events: auto;
  display: grid;
  place-items: center;
  transition: transform .22s var(--curva), box-shadow .22s var(--curva);
}

.gatilho:hover { transform: translateY(-2px) scale(1.03); }
.gatilho-marca { display: grid; place-items: center; width: 100%; height: 100%; }

/* Arrastado para outro canto (Fase 28): a posição é a que a pessoa escolheu neste site. */
.gatilho.movido { left: var(--bx); top: var(--by); right: auto; bottom: auto; }
.gatilho.arrastando { cursor: grabbing; transition: none; transform: scale(1.06); }
.gatilho:active { transform: translateY(0); }
.gatilho:focus-visible {
  outline: 2px solid var(--violeta);
  outline-offset: 3px;
}

.gatilho svg { width: 48px; height: 48px; display: block; border-radius: 16px; }

.gatilho .selo {
  position: absolute;
  top: -5px;
  right: -5px;
  min-width: 19px;
  height: 19px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--laranja);
  color: #2b1a00;
  font-size: 11px;
  font-weight: 700;
  display: none;
  align-items: center;
  justify-content: center;
  box-shadow: 0 0 0 2px #fff;
}

.gatilho .selo.visivel { display: flex; }
/* Quem é este contato: candidatos com "É este". */
.quem-e .candidatos { list-style: none; margin: 6px 0; padding: 0; display: grid; gap: 6px; }
.quem-e .candidatos li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; }
.quem-e .candidato { display: grid; min-width: 0; }
/* Duas linhas, não uma cortada: "RA-NsdEChv5c5jf34…" e "marcio jesus go…" não deixavam escolher (09/10/2026). */
.quem-e .candidato b, .quem-e .candidato .sub { overflow: hidden; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.quem-e .candidatos li + li { border-top: 1px solid var(--borda, rgba(127,127,127,.18)); padding-top: 6px; }
.vinculo-contato { margin: 4px 0 8px; }
.acesso-rapido { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin: 6px 0 4px; }
.acesso-rapido .copiar { padding: 3px 8px; }
.qual-reclamacao { margin: 4px 0 8px; font-size: 12px; }
.qual-reclamacao summary { cursor: pointer; font-weight: 600; }
.qual-reclamacao ul { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 5px; }
.qual-reclamacao li { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.qual-reclamacao li > span:first-child { flex: 1 1 160px; min-width: 0; }
.qual-reclamacao .copiar { padding: 2px 8px; }
.vinculo-contato a { cursor: pointer; text-decoration: underline; }
/* Guardando esta conversa: um ponto verde discreto no canto do botão. */
.gatilho.guardando::after {
  content: "";
  position: absolute;
  left: 3px;
  bottom: 3px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 0 2px #fff;
}

/* ---------- gaveta ---------- */

.gaveta {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: var(--largura, 380px);
  max-width: 96vw;
  background: var(--tela);
  border-left: 1px solid var(--borda);
  box-shadow: var(--sombra);
  display: flex;
  flex-direction: column;
  pointer-events: auto;
  transform: translateX(100%);
  transition: transform .26s var(--curva);
}

.gaveta.aberta { transform: translateX(0); }

/**
 * Solta do canto: vira janela.
 *
 * Ancorada é o padrão porque é o que não cobre a conversa. Mas quem usa
 * dois monitores ou precisa comparar duas telas quer mover — então
 * arrastar o cabeçalho troca para posicionamento livre, com altura
 * limitada e cantos arredondados dos dois lados.
 */
.gaveta.solta {
  top: var(--y, 60px);
  left: var(--x, 40px);
  right: auto;
  bottom: auto;
  height: min(78vh, 720px);
  border: 1px solid var(--borda);
  border-radius: 14px;
  overflow: hidden;
  transform: none;
  transition: none;
}

/**
 * Solto e minimizado: some, e volta onde estava.
 *
 * Ancorada, a gaveta se esconde deslizando para fora da tela
 * (translateX de 100%). Solta, não há "fora da tela" para onde deslizar
 * — e o transform:none acima anulava justamente o que a escondia, o
 * que deixava o painel flutuante impossível de minimizar. Aqui ele sai
 * do fluxo por completo; --x e --y continuam no elemento, então
 * reabrir o traz de volta exatamente no mesmo lugar.
 */
.gaveta.solta:not(.aberta) {
  display: none;
}

.gaveta.solta .topo { cursor: grab; }
.gaveta.solta.arrastando .topo { cursor: grabbing; }
.gaveta.solta.arrastando { user-select: none; }

/* Ancorada, o cabeçalho não arrasta — não haveria para onde. */
.topo { cursor: default; }

/* Alça de redimensionar: 6px de área de clique, traço só no hover. */
.punho {
  position: absolute;
  left: -3px;
  top: 0;
  bottom: 0;
  width: 6px;
  cursor: ew-resize;
  background: transparent;
}

.punho:hover,
.punho.ativo {
  background: var(--violeta);
  opacity: .5;
}

.topo {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 10px 8px 6px 14px;
  background: var(--tela);
  color: var(--texto);
  position: relative;
}

.topo-marca { display: grid; place-items: center; margin-right: 9px; }
.topo-marca svg { width: 28px; height: 28px; flex: none; }
.topo-texto { display: flex; flex-direction: column; min-width: 0; line-height: 1.25; }

.topo .titulo {
  font-weight: 650;
  font-size: 13.5px;
  letter-spacing: -.015em;
}

.topo .quem {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11.5px;
  color: var(--fraco);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 210px;
}

/* Ligado ou não: a cor diz, a frase explica. */
.topo .quem::before { content: ""; flex: none; width: 6px; height: 6px; border-radius: 50%; background: var(--borda); }
.topo .quem[data-estado="bom"]::before { background: #22b573; }
.topo .quem[data-estado="ruim"]::before { background: var(--laranja); }

.topo .espaco { flex: 1; }

.icone-botao {
  border: none;
  background: transparent;
  color: var(--fraco);
  width: 30px;
  height: 30px;
  border-radius: 9px;
  cursor: pointer;
  display: grid;
  place-items: center;
  font-size: 15px;
  line-height: 1;
  font-family: var(--fonte);
  transition: background .15s ease, color .15s ease;
}

.icone-botao:hover { background: var(--lilas); color: var(--violeta); }
.icone-botao[aria-expanded="true"] { background: var(--lilas); color: var(--violeta); }
.icone-botao:focus-visible {
  outline: 2px solid var(--violeta);
  outline-offset: 1px;
}

/* ---------- busca ---------- */

.busca {
  display: flex;
  padding: 4px 14px 10px;
  background: var(--tela);
  border-bottom: 1px solid var(--borda);
  position: relative;
}

.busca-icone {
  position: absolute;
  left: 25px;
  top: calc(50% - 3px);
  transform: translateY(-50%);
  color: var(--fraco);
  display: grid;
  pointer-events: none;
}

.busca input {
  flex: 1;
  min-width: 0;
  height: 34px;
  padding: 0 34px;
  border: 1px solid var(--borda);
  border-radius: 11px;
  background: var(--elevado);
  color: var(--texto);
  font-size: 13px;
  font-family: var(--fonte);
  line-height: 1.4;
  transition: border-color .15s ease, box-shadow .15s ease;
}

.busca input::placeholder { color: var(--fraco); }

.busca input:focus {
  outline: none;
  border-color: var(--brilho);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--brilho) 16%, transparent);
}

.busca button {
  position: absolute;
  right: 19px;
  top: calc(50% - 3px);
  transform: translateY(-50%);
  display: grid;
  place-items: center;
  width: 25px;
  height: 25px;
  border: none;
  border-radius: 8px;
  background: var(--roxo);
  color: #fff;
  cursor: pointer;
}
.busca input:placeholder-shown ~ button { display: none; }
.busca input:not(:placeholder-shown) ~ kbd, .busca input:focus ~ kbd { display: none; }
.busca kbd {
  position: absolute;
  right: 24px;
  top: calc(50% - 3px);
  transform: translateY(-50%);
  padding: 0 6px;
  border: 1px solid var(--borda);
  border-radius: 5px;
  color: var(--fraco);
  font: 500 10.5px/16px var(--fonte);
  pointer-events: none;
}

.busca button:hover { background: var(--roxo-forte); }

/* ---------- corpo ---------- */

.corpo {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 15px 14px 26px;
}

/* A tela nova chega de baixo, curta: diz que mudou sem fazer esperar. */
.corpo > * { animation: cw-chega .26s var(--curva) both; }
.corpo > *:nth-child(2) { animation-delay: .03s; }
.corpo > *:nth-child(3) { animation-delay: .06s; }
.corpo > *:nth-child(n + 4) { animation-delay: .08s; }

@keyframes cw-chega {
  from { opacity: 0; transform: translateY(7px); }
}

.corpo::-webkit-scrollbar { width: 9px; }
.corpo::-webkit-scrollbar-track { background: transparent; }
.corpo::-webkit-scrollbar-thumb {
  background: var(--borda);
  border-radius: 9px;
  border: 2px solid var(--fundo);
}

.bloco { margin-bottom: 15px; }

.rotulo {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: -.005em;
  color: var(--suave);
  margin-bottom: 7px;
}

.cartao {
  border: 1px solid var(--borda);
  border-radius: 13px;
  padding: 12px 13px;
  background: var(--elevado);
  box-shadow: var(--sombra-leve);
}

.cartao + .cartao { margin-top: 7px; }

.linha {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.nome {
  font-weight: 600;
  font-size: 14.5px;
  letter-spacing: -.015em;
  color: var(--texto);
}

.sub {
  font-size: 12px;
  color: var(--fraco);
  line-height: 1.45;
}

.numeros {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin-top: 10px;
}

/**
 * O contador é botão: clicar abre a lista daquele recorte.
 *
 * \`all: unset\` não serve aqui — o \`<button>\` traz fonte e alinhamento
 * próprios do agente do usuário, e o que se quer é a mesma caixa de
 * antes, só que clicável.
 */
.numero {
  display: block;
  width: 100%;
  font: inherit;
  color: inherit;
  background: var(--elevado);
  border: 1px solid var(--borda);
  border-radius: 9px;
  padding: 7px 4px;
  text-align: center;
  cursor: pointer;
  transition: border-color .15s ease, background .15s ease;
}

.numero:hover {
  border-color: var(--violeta);
  background: var(--superficie);
}

.numero:focus-visible {
  outline: 2px solid var(--violeta);
  outline-offset: 1px;
}

.numero b {
  display: block;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -.02em;
}

.numero span {
  font-size: 11px;
  color: var(--fraco);
}

/* ---------- etiquetas ---------- */

.tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2.5px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  border: 1px solid transparent;
  white-space: nowrap;
}

.tag.neutro {
  background: color-mix(in srgb, var(--fraco) 14%, transparent);
  color: var(--suave);
}
.tag.perigo {
  background: color-mix(in srgb, var(--perigo) 14%, transparent);
  color: var(--perigo);
}
.tag.atencao {
  background: color-mix(in srgb, var(--atencao) 16%, transparent);
  color: var(--atencao);
}
.tag.ok {
  background: color-mix(in srgb, var(--ok) 15%, transparent);
  color: var(--ok);
}
.tag.marca {
  background: color-mix(in srgb, var(--violeta) 15%, transparent);
  color: var(--violeta);
}
.tag.laranja {
  background: color-mix(in srgb, var(--laranja) 20%, transparent);
  color: var(--atencao);
}

/* ---------- caso ---------- */

.caso {
  display: block;
  text-decoration: none;
  color: inherit;
  position: relative;
  border: 1px solid var(--borda);
  border-radius: 13px;
  padding: 11px 13px;
  background: var(--elevado);
  box-shadow: var(--sombra-leve);
  cursor: pointer;
  transition: border-color .15s ease, transform .2s var(--curva), box-shadow .2s var(--curva);
}

.caso + .caso { margin-top: 7px; }
.caso:hover {
  border-color: color-mix(in srgb, var(--violeta) 45%, var(--borda));
  transform: translateY(-1px);
}
/* Fora do prazo: um ponto ao lado do número, e não uma tarja no cartão inteiro. */
.caso.grave .linha:first-child .sub:first-child::before { content: ""; display: inline-block; width: 7px; height: 7px; margin-right: 6px; border-radius: 50%; background: var(--perigo); }
.caso.fechado { background: transparent; box-shadow: none; }
.caso.fechado .titulo-caso { color: var(--suave); }

.caso .titulo-caso {
  font-weight: 500;
  font-size: 13px;
  line-height: 1.4;
  letter-spacing: -.008em;
  margin: 3px 0 6px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.caso .rodape {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  align-items: center;
}

.caso .links-caso {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 6px;
}

.caso .links-caso a {
  font-size: 11px;
  color: var(--violeta);
  cursor: pointer;
  text-decoration: none;
}

.caso .links-caso a:hover {
  text-decoration: underline;
}

/* ---------- sugestões ---------- */

.sugestao {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 12px;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--suave);
  background: var(--superficie);
}

.sugestao + .sugestao { margin-top: 6px; }
.sugestao .marca-tom {
  width: 3px;
  border-radius: 3px;
  flex: none;
  background: var(--fraco);
}
.sugestao.danger .marca-tom { background: var(--perigo); }
.sugestao.warning .marca-tom { background: var(--laranja); }
.sugestao.info .marca-tom { background: var(--violeta); }

/* ---------- macro ---------- */

.macro {
  border: 1px solid var(--borda);
  border-radius: 13px;
  padding: 11px 13px;
  background: var(--elevado);
  box-shadow: var(--sombra-leve);
}

.macro + .macro { margin-top: 6px; }

.macro pre {
  margin: 7px 0 0;
  font-family: var(--fonte);
  font-size: 12px;
  line-height: 1.5;
  color: var(--fraco);
  white-space: pre-wrap;
  max-height: 70px;
  overflow: hidden;
}

.copiar {
  border: 1px solid var(--borda);
  background: var(--elevado);
  color: var(--suave);
  border-radius: 9px;
  padding: 5px 11px;
  transition: border-color .15s ease, color .15s ease, background .15s ease;
  font-size: 11.5px;
  font-weight: 500;
  cursor: pointer;
  font-family: var(--fonte);
  white-space: nowrap;
}

.copiar:hover { border-color: var(--violeta); color: var(--violeta); }

.copiar:disabled,
.acao:disabled {
  opacity: .55;
  cursor: progress;
}

/* ---------- formulário ---------- */

/**
 * Campo de texto e de seleção do painel.
 *
 * Existe porque a gaveta tem 380 px: cada campo ocupa a largura toda e
 * empilha, e um campo sem estilo próprio herdaria fonte e cor do site
 * hospedeiro — no WhatsApp Web, texto branco em fundo branco.
 */
.campo {
  width: 100%;
  box-sizing: border-box;
  margin-top: 8px;
  padding: 8px 10px;
  border: 1px solid var(--borda);
  border-radius: 9px;
  background: var(--elevado);
  color: var(--texto);
  font-family: var(--fonte);
  font-size: 12.5px;
  line-height: 1.45;
}

.campo:focus {
  outline: none;
  border-color: var(--violeta);
}

.campo::placeholder { color: var(--fraco); }

/* Régua de humor: cinco degraus, sempre na mesma linha. */
.humores {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 5px;
}

.humor {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 7px 2px;
  border: 1px solid var(--borda);
  border-radius: 10px;
  background: var(--elevado);
  color: var(--fraco);
  font-family: var(--fonte);
  cursor: pointer;
}

.humor:hover { border-color: var(--violeta); }

.humor .emoji {
  font-size: 16px;
  line-height: 1.1;
  /* A fonte da extensão não tem emoji; sem isto vira quadrado vazio. */
  font-family: "Apple Color Emoji", "Segoe UI Emoji",
    "Noto Color Emoji", sans-serif;
}

.humor .legenda {
  font-size: 9px;
  line-height: 1.15;
  letter-spacing: -.01em;
  text-align: center;
}

.humor[aria-pressed="true"] {
  border-color: var(--violeta);
  background: color-mix(in srgb, var(--violeta) 14%, transparent);
  color: var(--violeta);
  font-weight: 600;
}

.escolhas {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.escolha {
  border: 1px solid var(--borda);
  border-radius: 8px;
  background: var(--elevado);
  color: var(--suave);
  padding: 3.5px 12px;
  font-size: 11.5px;
  font-weight: 500;
  font-family: var(--fonte);
  cursor: pointer;
}

.escolha.sim[aria-pressed="true"] {
  border-color: var(--ok);
  background: color-mix(in srgb, var(--ok) 14%, transparent);
  color: var(--ok);
}

.escolha.nao[aria-pressed="true"] {
  border-color: var(--perigo);
  background: color-mix(in srgb, var(--perigo) 14%, transparent);
  color: var(--perigo);
}

/* Mensagem de erro do formulário — vazia, não ocupa espaço. */
.sub.falha {
  color: var(--perigo);
  margin-top: 8px;
}

.sub.falha:empty { display: none; }

/* ---------- rodapé de canais ---------- */

/**
 * As três filas da operação, lado a lado.
 *
 * Fica acima do rodapé de opções, colado nele, porque é navegação e
 * não configuração — e porque no alto já existem a busca e o cabeçalho.
 */
/**
 * Cinco abas, não quatro.
 *
 * Atividades entrou ao lado de Painel. Em 320px de gaveta são 64px por
 * aba — daí a fonte um ponto menor e a quebra de linha desligada: um
 * rótulo partido no meio é pior do que um rótulo apertado.
 */
.canais {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  border-top: 1px solid var(--borda);
  background: var(--fundo);
  padding: 5px 6px 6px;
  gap: 2px;
}

.canais button {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--fraco);
  padding: 6px 2px 5px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 10.5px;
  font-weight: 500;
  font-family: var(--fonte);
  cursor: pointer;
  transition: color .12s ease, background .12s ease;
}

.canais button span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; }

.canais button:hover { color: var(--texto); background: var(--superficie); }

.canais button[aria-pressed="true"] {
  color: var(--violeta);
  font-weight: 600;
  background: var(--lilas);
}
.canais button:active .ic { transform: scale(.9); }
.canais .ic { transition: transform .15s var(--curva); }

.canais button:focus-visible { outline: 2px solid var(--violeta); outline-offset: -2px; }

/* ---------- filtros em chip ---------- */

/**
 * A barra de filtros da fila — etapa, segmento, escopo.
 *
 * Quebra em várias linhas de propósito: numa gaveta de 380 px, cinco
 * etapas com contagem não cabem numa linha só, e rolagem horizontal
 * esconde justamente o filtro que a pessoa procura.
 */
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 9px;
}

.chip {
  border: 1px solid var(--borda);
  border-radius: 999px;
  background: var(--elevado);
  color: var(--fraco);
  padding: 3px 9px;
  font-size: 11px;
  font-weight: 500;
  font-family: var(--fonte);
  cursor: pointer;
  white-space: nowrap;
}

.chip:hover { border-color: var(--violeta); color: var(--violeta); }

.chip[aria-pressed="true"] {
  border-color: var(--violeta);
  background: color-mix(in srgb, var(--violeta) 14%, transparent);
  color: var(--violeta);
  font-weight: 600;
}

/* ---------- avançar e voltar etapa ---------- */

.etapas {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 9px;
  padding-top: 8px;
  border-top: 1px dashed var(--borda);
}

.passo {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--borda);
  border-radius: 8px;
  background: var(--elevado);
  color: var(--suave);
  padding: 5px 7px;
  font-size: 11px;
  font-weight: 500;
  font-family: var(--fonte);
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Ao lado de um título, o botão tem o tamanho dele. */
.linha > .passo { flex: none; padding: 4px 10px; }

.passo:hover {
  border-color: var(--violeta);
  color: var(--violeta);
}

.passo:disabled { opacity: .55; cursor: progress; }

/* Ponta do fluxo: informa, não convida ao clique. */
.passo.vazio {
  border-style: dashed;
  color: var(--fraco);
  cursor: default;
  text-align: center;
}

/**
 * Mover para qualquer etapa.
 *
 * Fica abaixo dos dois botões de passo, discreto: pular etapa é o caso
 * menos frequente, e um seletor do tamanho dos botões competiria com
 * eles pela atenção.
 */
.etapa-direta {
  margin-top: 6px;
  padding: 4px 8px;
  font-size: 11px;
  color: var(--fraco);
}

.etapa-direta:hover {
  border-color: var(--violeta);
  color: var(--violeta);
}

/* ---------- recado passageiro ---------- */

.recado {
  border-radius: 9px;
  padding: 8px 11px;
  font-size: 12px;
  line-height: 1.45;
  margin-bottom: 12px;
  border: 1px solid transparent;
}

.recado.ok {
  background: color-mix(in srgb, var(--ok) 13%, transparent);
  border-color: color-mix(in srgb, var(--ok) 35%, transparent);
  color: var(--ok);
}

.recado.atencao {
  background: color-mix(in srgb, var(--laranja) 13%, transparent);
  border-color: color-mix(in srgb, var(--laranja) 40%, transparent);
  color: var(--atencao);
}

.recado.perigo {
  background: color-mix(in srgb, var(--perigo) 13%, transparent);
  border-color: color-mix(in srgb, var(--perigo) 35%, transparent);
  color: var(--perigo);
}

/* ---------- estados ---------- */

.aviso {
  border: 1px solid color-mix(in srgb, var(--laranja) 45%, transparent);
  background: color-mix(in srgb, var(--laranja) 12%, transparent);
  color: var(--atencao);
  border-radius: 10px;
  padding: 9px 11px;
  font-size: 12px;
  line-height: 1.45;
  margin-bottom: 13px;
}

.vazio {
  text-align: center;
  padding: 36px 18px;
  color: var(--fraco);
  font-size: 12.5px;
  line-height: 1.5;
}

.vazio b {
  display: block;
  color: var(--texto);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -.01em;
  margin-bottom: 6px;
}

.acao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 13px;
  border: none;
  border-radius: 10px;
  background: linear-gradient(180deg, #8d2be6, #7420c4);
  color: #fff;
  padding: 9px 15px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -.01em;
  cursor: pointer;
  font-family: var(--fonte);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .22), 0 1px 2px rgba(93, 27, 156, .35);
  transition: filter .15s ease, transform .15s var(--curva);
}

.acao:hover { filter: brightness(1.08); }
.acao:active { transform: scale(.985); }

.carregando {
  position: relative;
  height: 210px;
  color: transparent;
  overflow: hidden;
  border-radius: 13px;
}

/* O formato do que vem, no lugar de "Consultando…". */
.carregando::before {
  content: "";
  position: absolute;
  inset: 0;
  background:
    linear-gradient(var(--borda) 0 0) 0 0 / 58% 18px,
    linear-gradient(var(--superficie) 0 0) 0 28px / 40% 12px,
    linear-gradient(var(--superficie) 0 0) 0 56px / 100% 154px;
  background-repeat: no-repeat;
  animation: cw-pulsa 1.3s ease-in-out infinite;
}

@keyframes cw-pulsa { 50% { opacity: .5; } }

.rodape-painel {
  padding: 9px 14px;
  border-top: 1px solid var(--borda);
  background: var(--superficie);
  font-size: 11px;
  color: var(--fraco);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.rodape-painel a {
  color: var(--violeta);
  text-decoration: none;
  font-weight: 500;
  cursor: pointer;
}

.rodape-painel a:hover { text-decoration: underline; }

.rodape-direita { display: flex; gap: 12px; }

/* Avisos ao abrir: etiquetas curtas, lado a lado. */
.avisos-contato {
  list-style: none;
  margin: 0 0 12px;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.avisos-contato li {
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.45;
  background: var(--superficie);
  color: var(--suave);
}

.avisos-contato li.perigo { background: color-mix(in srgb, var(--perigo) 11%, transparent); color: var(--perigo); }
.avisos-contato li.atencao { background: color-mix(in srgb, var(--laranja) 18%, transparent); color: var(--atencao); }
.avisos-contato[hidden] { display: none; }

/* "Guardando sozinho" — uma linha de estado, com pausar. */
.guardar-sozinho { display: flex; align-items: baseline; gap: 8px; justify-content: space-between; }
.guardar-sozinho a { color: var(--violeta); font-size: 12px; font-weight: 500; cursor: pointer; white-space: nowrap; }

/* As quatro abas do contato: Agora, Dossiê, Responder, Histórico. */
.abas-contato {
  display: flex;
  gap: 2px;
  margin: 16px 0 12px;
  padding: 3px;
  border-radius: 11px;
  background: color-mix(in srgb, var(--fraco) 13%, transparent);
}
.abas-contato button {
  flex: 1;
  padding: 5px 4px;
  border: none;
  border-radius: 8px;
  background: none;
  transition: color .15s ease, background .2s var(--curva);
  color: var(--fraco);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}
.abas-contato button:hover { color: var(--texto); }
.abas-contato button[aria-selected="true"] { color: var(--texto); background: var(--elevado); box-shadow: 0 1px 2px rgba(45, 25, 75, .12); }
.aba-contagem {
  font-size: 10.5px;
  font-weight: 500;
  color: var(--fraco);
}
.aba-painel[hidden] { display: none; }
.aba-vazia { margin: 14px 2px; font-size: 12.5px; color: var(--fraco); line-height: 1.5; }

/* Cabeçalho do cliente: quem é, a conta, as frentes abertas e o humor. */
.cabecalho-cliente {
  margin: 0 0 11px;
  display: grid;
  gap: 5px;
}
.cab-linha { display: flex; align-items: center; gap: 6px; min-width: 0; }
.cab-nome {
  font-size: 17px;
  font-weight: 650;
  letter-spacing: -.02em;
  line-height: 1.25;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.cab-conta { font-size: 12px; color: var(--fraco); }
.cab-frentes { display: flex; flex-wrap: wrap; gap: 5px; }
.frente-chip {
  font-size: 11.5px;
  font-weight: 500;
  padding: 2.5px 9px;
  border-radius: 999px;
  background: var(--lilas);
  color: var(--violeta);
  white-space: nowrap;
}
.frente-chip.perigo { background: color-mix(in srgb, var(--perigo) 11%, transparent); color: var(--perigo); }
.frente-chip.calmo { background: var(--superficie); color: var(--fraco); }
.termometro {
  margin-left: auto;
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: var(--superficie);
}
.termometro[hidden] { display: none; }

/* O que fazer agora (Fase 28): uma linha com a abordagem, o roteiro abre no clique. */
.agora-conversa {
  margin: 8px 0 0;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--superficie);
  border-left: 3px solid var(--violeta);
  font-size: 12.5px;
}
.agora-conversa.atencao { border-left-color: var(--atencao); }
.agora-conversa.perigo { border-left-color: var(--perigo); }
.agora-conversa summary { cursor: pointer; list-style: none; }
.agora-conversa summary::-webkit-details-marker { display: none; }
.agora-conversa .agora-rotulo { color: var(--fraco); }
.agora-conversa .agora-porque { margin: 6px 0 0; color: var(--fraco); }
.agora-conversa .agora-roteiro { margin: 6px 0 0; padding-left: 18px; }
.agora-conversa .agora-roteiro li { margin: 2px 0; }

/* O copiloto da tratativa (1.128): o próximo passo e o texto da IA, embaixo do "o que fazer". */
.copiloto-conversa {
  margin: 6px 0 0;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--superficie);
  border: 1px solid var(--borda);
  font-size: 12.5px;
}
.copiloto-conversa .copiloto-rotulo { font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: .03em; color: var(--fraco); }
.copiloto-conversa .copiloto-passo { margin: 3px 0 0; font-weight: 600; }
.copiloto-conversa .copiloto-porque { margin: 2px 0 0; color: var(--fraco); }
.copiloto-conversa .copiloto-texto { margin: 6px 0 0; padding: 6px 8px; border-radius: 8px; background: var(--fundo); white-space: pre-wrap; }
.copiloto-conversa .copiloto-acoes { display: flex; gap: 6px; margin-top: 6px; }

/* O resumo que situa (Fase 28): quer, feito, prometido, falta, risco — com a citação. */
.situacao { margin: 8px 0 0; display: grid; grid-template-columns: auto 1fr; gap: 4px 10px; font-size: 12.5px; }
.situacao dt { color: var(--fraco); font-weight: 600; }
.situacao dd { margin: 0; min-width: 0; }
.situacao ul { margin: 0; padding-left: 16px; }
.situacao li { margin: 0 0 3px; }
.situacao .citacao { display: block; color: var(--fraco); font-size: 11.5px; font-style: italic; overflow-wrap: anywhere; }
.situacao .quando { font-size: 11px; color: var(--fraco); white-space: nowrap; }
.situacao .quando.vencida { color: var(--perigo); font-weight: 600; }

/* O impacto que a conversa mostra (Fase 28): a condição dada, com o valor e um clique. */
.impacto-conversa {
  margin: 8px 0 0;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px dashed var(--atencao);
  font-size: 12.5px;
}
.impacto-conversa .impacto-titulo { margin: 0 0 4px; font-weight: 600; }
.impacto-conversa .impacto-item + .impacto-item { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--borda); }
.impacto-conversa p { margin: 0; }
.impacto-conversa .citacao { color: var(--fraco); font-size: 11.5px; font-style: italic; overflow-wrap: anywhere; margin: 2px 0 6px; }
.impacto-conversa .valor-impacto {
  width: 90px;
  font: inherit;
  padding: 3px 6px;
  border: 1px solid var(--borda);
  border-radius: 6px;
  background: var(--fundo);
  color: var(--texto);
}
.impacto-conversa .impacto-feito { color: var(--ok, #16a34a); }

/* Os três tons (Fase 28): abas, e o texto editável antes de copiar. */
.tons { margin-top: 10px; }
.tons-abas { display: flex; gap: 4px; margin: 6px 0; }
.tons-abas button {
  flex: 1;
  padding: 4px 6px;
  font: inherit;
  font-size: 12px;
  border: 1px solid var(--borda);
  border-radius: 999px;
  background: transparent;
  color: var(--texto);
  cursor: pointer;
}
.tons-abas button[aria-selected="true"] { background: var(--violeta); border-color: var(--violeta); color: #fff; }
.texto-tom {
  width: 100%;
  box-sizing: border-box;
  resize: vertical;
  font: inherit;
  font-size: 12.5px;
  line-height: 1.45;
  padding: 7px 9px;
  border: 1px solid var(--borda);
  border-radius: 8px;
  background: var(--fundo, transparent);
  color: var(--texto);
}
.termometro.h1, .termometro.h2 { color: var(--perigo); }
.termometro.h3 { color: var(--fraco); }
.termometro.h4, .termometro.h5 { color: var(--ok, #16a34a); }

/* "Na conversa: e-mail x" — completar só com o clique. */
.completar-conversa {
  margin: 0 0 10px;
  padding: 9px 11px;
  border: 1px dashed var(--borda);
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.45;
  display: grid;
  gap: 7px;
}
.completar-conversa p { margin: 0; }
.completar-conversa .acao {
  justify-self: start;
  width: auto;
  margin: 0;
  padding: 5px 11px;
  font-size: 12px;
}
.completar-conversa.feito { border-style: solid; border-color: color-mix(in srgb, var(--ok, #16a34a) 45%, var(--borda)); }
.completar-conversa .erro-completar { color: var(--perigo); }

.gaveta:focus { outline: none; }

.ajuda-atalhos {
  margin: 0;
  padding: 8px 14px;
  border-top: 1px solid var(--borda);
  font-size: 11px;
  line-height: 1.8;
  color: var(--fraco);
}

.ajuda-atalhos kbd {
  font: inherit;
  font-size: 10.5px;
  padding: 0 5px;
  border: 1px solid var(--borda);
  border-radius: 4px;
  color: var(--texto, inherit);
}

/* ---------- ícones de traço (out/2026) ---------- */

.ic { flex: none; display: block; }

/* ---------- o menu do cabeçalho (out/2026) ---------- */

.menu-painel {
  position: absolute;
  top: 50px;
  right: 8px;
  z-index: 5;
  width: 252px;
  padding: 5px;
  border: 1px solid var(--borda);
  border-radius: 12px;
  background: var(--elevado);
  box-shadow: var(--sombra);
  animation: cw-surgir .14s ease-out;
}

.menu-painel[hidden] { display: none; }

.menu-painel button,
.menu-painel .auto {
  width: 100%;
  display: grid;
  grid-template-columns: 18px 1fr auto;
  align-items: center;
  gap: 9px;
  padding: 7px 9px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--texto);
  font: inherit;
  font-size: 12.5px;
  text-align: left;
  cursor: pointer;
  user-select: none;
}

.menu-painel button:hover,
.menu-painel button:focus-visible,
.menu-painel .auto:hover { background: var(--superficie); outline: none; }

.menu-painel .ic { color: var(--fraco); }
.menu-painel .menu-estado { color: var(--fraco); font-size: 11.5px; display: flex; }
.menu-painel [aria-checked="true"] .menu-estado { color: var(--violeta); }
.menu-painel kbd { font: inherit; font-size: 10.5px; padding: 0 5px; border: 1px solid var(--borda); border-radius: 4px; }
.menu-painel hr { border: none; border-top: 1px solid var(--borda); margin: 4px 2px; }

.menu-painel .auto input {
  width: 14px;
  height: 14px;
  margin: 0;
  accent-color: var(--violeta);
  cursor: pointer;
}

@keyframes cw-surgir {
  from { opacity: 0; transform: translateY(-5px) scale(.98); }
  to { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  .raiz *, .raiz *::before { animation: none !important; transition: none !important; }
}

/* ---------- caso: voltar, passos em grade, relato recolhido (out/2026) ---------- */

.migalha {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  margin: 0 0 9px;
  padding: 3px 8px 3px 5px;
  border: none;
  border-radius: 7px;
  background: transparent;
  color: var(--suave);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.migalha:hover { background: var(--superficie); color: var(--violeta); }

.grupo-acoes { margin-top: 9px; }

.grupo-rotulo {
  display: block;
  font-size: 11px;
  color: var(--fraco);
  margin-bottom: 5px;
}

.grade-acoes {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 5px;
}

.acao-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  padding: 6px 9px;
  border: 1px solid var(--borda);
  border-radius: 8px;
  background: var(--elevado);
  color: var(--texto);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  transition: border-color .12s ease, background .12s ease;
}

.acao-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.acao-chip .ic { color: var(--violeta); }
.acao-chip.copia .ic { color: var(--fraco); }
.acao-chip:hover { border-color: var(--violeta); background: color-mix(in srgb, var(--violeta) 6%, var(--elevado)); }
.acao-chip:disabled { opacity: .55; cursor: progress; }

.sub.feito { display: flex; align-items: center; gap: 5px; color: var(--ok); margin: 2px 0 0; }

.relato-caixa.recolhido .macro pre {
  max-height: 10.5em !important;
  overflow: hidden;
  -webkit-mask-image: linear-gradient(#000 65%, transparent);
  mask-image: linear-gradient(#000 65%, transparent);
}

.link-mais {
  margin-top: 4px;
  padding: 2px 0;
  border: none;
  background: none;
  color: var(--violeta);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}

.link-mais:hover { text-decoration: underline; }

/* Os números nas abas (out/2026): pequenos, no canto do ícone. */
.canais .conta {
  position: absolute;
  top: 2px;
  left: calc(50% + 5px);
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--lilas);
  color: var(--violeta);
  font-style: normal;
  font-size: 9.5px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 0 0 2px var(--fundo);
}
.canais .conta[hidden] { display: none; }
.canais .conta.atrasou { background: var(--laranja); color: #2b1a00; }

/* O caso aberto: voltar à esquerda, anterior · 3 de 12 · próximo à direita. */
.migalha-linha { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 9px; }
.migalha-linha .migalha { margin: 0; }
.navegar { display: inline-flex; align-items: center; gap: 4px; }
.navegar .sub { font-variant-numeric: tabular-nums; min-width: 48px; text-align: center; }
.icone-chip {
  display: grid;
  place-items: center;
  width: 28px;
  height: 26px;
  border: 1px solid var(--borda);
  border-radius: 7px;
  background: var(--elevado);
  color: var(--suave);
  cursor: pointer;
}
.icone-chip:hover:not(:disabled) { border-color: var(--violeta); color: var(--violeta); }
.icone-chip:disabled { opacity: .35; cursor: default; }

.acao-chip span { flex: 1; }

/* A aba Caso: campos em duas colunas, o que falta marcado no campo. */
.grade-campos { display: grid; grid-template-columns: 1fr 1fr; gap: 0 8px; }
.campo-caso { display: block; margin-top: 8px; }
.campo-caso .campo { margin-top: 4px; }
.campo-caso.faltando .campo { border-color: color-mix(in srgb, var(--laranja) 70%, var(--borda)); }
.falta-ponto { margin-left: 4px; padding: 0 5px; border-radius: 999px; background: color-mix(in srgb, var(--laranja) 20%, transparent); color: var(--atencao); font-size: 9.5px; letter-spacing: .02em; }

/* Outras frentes do contato: uma linha cada, clicável inteira. */
.frente-linha {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 5px;
  padding: 8px 10px;
  border: 1px solid var(--borda);
  border-radius: 9px;
  background: var(--superficie);
  color: var(--texto);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.frente-linha:hover { border-color: var(--violeta); }
.frente-linha .frente-nome { font-weight: 600; font-size: 12.5px; }
.frente-linha .sub { flex: 1; }
.frente-linha .ic { color: var(--fraco); }

.aviso-linha { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 0; }
.aviso-linha .link-mais { margin: 0; white-space: nowrap; color: var(--atencao); font-weight: 600; }

/* Perguntar, anotar e lembrar: três botões, um formulário por vez. */
.grade-acoes.tres { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.acao-chip[aria-expanded="true"] {
  border-color: var(--violeta);
  background: color-mix(in srgb, var(--violeta) 11%, var(--elevado));
  color: var(--violeta);
}
.painel-acao { margin-top: 7px; animation: cw-surgir .14s ease-out; }
.painel-acao[hidden] { display: none; }
.painel-acao .cartao .rotulo:first-child { margin-bottom: 4px; }
.sugestoes-pergunta { display: flex; flex-wrap: wrap; gap: 5px; margin: 6px 0 2px; }
.sugestoes-pergunta .chip { white-space: normal; text-align: left; line-height: 1.35; padding: 4px 9px; }
.pergunta-linha { display: flex; gap: 6px; align-items: flex-end; }
.pergunta-linha .campo { flex: 1; min-height: 34px; resize: vertical; }
.pergunta-linha .acao { margin: 0; padding: 7px 12px; font-size: 12.5px; }

/* Voltar, avançar e "outra etapa" numa linha só. */
.etapas .etapa-direta {
  flex: 0 1 118px;
  width: auto;
  min-width: 0;
  margin: 0;
  padding: 5px 6px;
  font-size: 11px;
  cursor: pointer;
}

/* Voltar é raro: só a seta, e o nome fica na dica. O avançar ganha o espaço e não corta o nome. */
.etapas .passo[data-direcao="voltar"] { flex: 0 0 34px; padding-left: 0; padding-right: 0; }

.passo.avancar {
  border-color: color-mix(in srgb, var(--violeta) 45%, var(--borda));
  color: var(--violeta);
  font-weight: 600;
}

/* ---------- faça agora (30/12/2026) ---------- */

.faca {
  position: relative;
  margin: 0 0 12px;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--brilho, #a543fa) 26%, var(--borda));
  border-radius: 16px;
  background: linear-gradient(180deg, var(--lilas), var(--elevado) 78px);
  box-shadow: 0 10px 28px -18px rgba(116, 32, 196, .45);
}
.faca-topo { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.faca-olho { font-size: 11.5px; font-weight: 600; color: var(--violeta); }
.faca-olho.urgente::after { content: ""; display: inline-block; width: 7px; height: 7px; margin-left: 6px; border-radius: 50%; background: var(--laranja); vertical-align: 1px; }
.faca-sobre { min-width: 0; font-size: 11.5px; color: var(--fraco); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.faca h2 { margin: 4px 0 0; font-size: 16.5px; font-weight: 650; line-height: 1.28; letter-spacing: -.02em; text-wrap: balance; }
.faca-porque { margin: 3px 0 0; font-size: 12.5px; line-height: 1.45; color: var(--suave); }
.faca-msg { margin-top: 11px; }
.faca-fontes { display: flex; gap: 12px; margin-bottom: 5px; }
.faca-fontes button {
  padding: 0 0 2px;
  border: none;
  border-bottom: 2px solid transparent;
  background: none;
  color: var(--fraco);
  font: 500 11.5px/1.5 var(--fonte);
  cursor: pointer;
}
.faca-fontes button[aria-selected="true"] { color: var(--violeta); border-bottom-color: var(--violeta); }
.faca-texto {
  display: block;
  width: 100%;
  min-height: 74px;
  padding: 10px 12px;
  border: 1px solid var(--borda);
  border-radius: 12px;
  background: var(--fundo);
  color: var(--texto);
  font: 400 13px/1.5 var(--fonte);
  resize: none;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.faca-texto:focus { outline: none; border-color: var(--brilho, #a543fa); box-shadow: 0 0 0 3px color-mix(in srgb, var(--brilho, #a543fa) 16%, transparent); }
.faca-acoes { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; margin-top: 11px; }
.faca-acoes .acao { margin: 0; flex: 1 1 auto; }
.faca-acoes .passo { flex: 0 1 auto; padding: 8px 13px; border-radius: 10px; font-size: 12.5px; }
/* Pôs na conversa: a vez agora é de registrar. */
.faca-acoes .passo.vez { border-color: var(--violeta); color: var(--violeta); background: var(--lilas); animation: cw-vez .5s var(--curva); }
@keyframes cw-vez { 40% { transform: scale(1.05); } }
.faca-feito { display: inline-flex; align-items: center; gap: 5px; padding: 0 6px; font-size: 12.5px; font-weight: 600; color: var(--ok); animation: cw-vez .5s var(--curva); }
.faca-depois { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; margin-top: 11px; padding-top: 10px; border-top: 1px solid var(--borda); font-size: 12px; color: var(--fraco); }
.faca-depois button { padding: 0; border: none; background: none; color: var(--violeta); font: 500 12px/1.4 var(--fonte); text-align: left; cursor: pointer; }
.faca-depois button:hover { text-decoration: underline; }
.faca-calma { display: flex; align-items: center; gap: 11px; font-size: 12.5px; color: var(--fraco); }
.faca-calma b { display: block; font-size: 14px; font-weight: 600; color: var(--texto); }
.faca-calma .ic { padding: 7px; width: 34px; height: 34px; border-radius: 11px; background: color-mix(in srgb, var(--ok) 13%, transparent); color: var(--ok); }

/* Como falar: o jeito que a conversa pede. O roteiro abre no clique. */
.faca-jeito { margin-top: 9px; font-size: 12.5px; color: var(--suave); }
.faca-jeito summary { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 8px; border-radius: 999px; background: color-mix(in srgb, var(--laranja) 18%, transparent); color: var(--atencao); font-weight: 500; font-size: 12px; cursor: pointer; list-style: none; }
.faca-jeito summary::-webkit-details-marker { display: none; }
.faca-jeito.perigo summary { background: color-mix(in srgb, var(--perigo) 11%, transparent); color: var(--perigo); }
.faca-jeito p { margin: 7px 0 0; color: var(--fraco); }
.faca-jeito ol { margin: 6px 0 0; padding-left: 18px; }
.faca-jeito li { margin: 2px 0; }

/* Os atalhos do contato: o que se usa durante a conversa, sempre na mesma ordem. */
.atalhos-contato { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.atalhos-contato .acao-chip { justify-content: center; flex-direction: column; gap: 4px; padding: 9px 4px 8px; border-radius: 12px; text-align: center; font-size: 11.5px; box-shadow: var(--sombra-leve); }
.atalhos-contato .acao-chip span { flex: none; max-width: 100%; }

/* As duas notas, lado a lado, e o que move a do Reclame Aqui. */
.notas-do-dia { display: grid; grid-template-columns: 1fr 1fr; margin-bottom: 15px; padding: 0; overflow: hidden; }
.notas-do-dia button { padding: 12px 14px; border: none; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: background .15s ease; }
.notas-do-dia button:hover { background: var(--superficie); }
.notas-do-dia button + button { border-left: 1px solid var(--borda); }
.notas-do-dia .sub { display: block; }
.notas-do-dia button > b { font-size: 25px; font-weight: 650; letter-spacing: -.03em; line-height: 1.25; font-variant-numeric: tabular-nums; }
.notas-do-dia .tag { margin-left: 7px; vertical-align: 4px; }
.notas-do-dia .ganho { grid-column: 1 / -1; border-left: none; border-top: 1px solid var(--borda); font-size: 12.5px; color: var(--suave); }
.notas-do-dia .ganho b { font-size: inherit; letter-spacing: 0; color: var(--ok); }

/* De onde tirei, acertou, errou. */
.provas { margin-top: 10px; font-size: 11.5px; color: var(--fraco); }
.provas-fora { margin: 0 0 6px; padding: 6px 10px; border-radius: 9px; background: color-mix(in srgb, var(--laranja) 16%, transparent); color: var(--atencao); line-height: 1.45; }
.provas-linha { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.provas summary { cursor: pointer; font-weight: 500; }
.provas summary:hover { color: var(--texto); }
.provas ul { list-style: none; margin: 7px 0 0; padding: 0 0 0 10px; border-left: 2px solid color-mix(in srgb, var(--violeta) 30%, transparent); display: grid; gap: 6px; }
.provas li b { color: var(--texto); font-weight: 600; }
.provas li span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.provas-voto { flex: none; display: flex; gap: 2px; }
.provas-voto button { padding: 1px 7px; border: none; border-radius: 7px; background: none; color: var(--fraco); font: 500 11.5px/1.6 var(--fonte); cursor: pointer; }
.provas-voto button:first-child:hover { background: color-mix(in srgb, var(--ok) 13%, transparent); color: var(--ok); }
.provas-voto button:last-child:hover { background: color-mix(in srgb, var(--perigo) 11%, transparent); color: var(--perigo); }
.provas-motivo { display: flex; gap: 6px; margin-top: 7px; }
.provas-motivo[hidden] { display: none; }
.provas-motivo .campo { flex: 1; margin: 0; height: 32px; }
.provas-motivo .acao { margin: 0; padding: 0 12px; font-size: 12px; }
`;

  /**
   * Estilo do atalho de respostas prontas.
   *
   * Duas superfícies, e por isso duas raízes: `.gatilho-atalho` mora
   * **dentro** do rodapé do WhatsApp, em fluxo com os botões deles; a
   * `.janela-atalho` é fixa na tela, ancorada ao botão. Se fossem uma
   * só, ou o botão herdaria o `position: fixed` da janela, ou a janela
   * ficaria presa ao recorte do rodapé.
   *
   * Cores e tipografia vêm de `CORES`, a mesma paleta do painel.
   */
  CW.CSS_ATALHO = `
:host { all: initial; }

* { box-sizing: border-box; }

.tema {
${CORES}
  font-family: var(--fonte);
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--texto);
  font-synthesis-weight: none;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

@media (prefers-color-scheme: dark) {
  .tema[data-tema="auto"] { ${ESCURO} }
}

.tema[data-tema="escuro"] { ${ESCURO} }

/* ---------- o botão no rodapé ---------- */

.gatilho-atalho {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 32px;
  padding: 0 11px;
  margin: 0 2px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: color-mix(in srgb, var(--violeta) 12%, transparent);
  color: var(--violeta);
  font-family: var(--fonte);
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background .12s, border-color .12s;
}

.gatilho-atalho:hover {
  background: color-mix(in srgb, var(--violeta) 20%, transparent);
  border-color: color-mix(in srgb, var(--violeta) 35%, transparent);
}

.gatilho-atalho[aria-expanded="true"] {
  background: var(--violeta);
  color: #fff;
}

/**
 * O rodapé pode ser estreito — janela dividida, tela pequena.
 * Abaixo de 520px o rótulo sai e sobra o raio, que continua clicável.
 */
@media (max-width: 520px) {
  .gatilho-atalho .rotulo { display: none; }
  .gatilho-atalho { padding: 0 8px; }
}

/* ---------- a janela ---------- */

.janela-atalho {
  position: fixed;
  z-index: 2147483001;
  width: 400px;
  max-width: calc(100vw - 24px);
  max-height: min(460px, calc(100vh - 120px));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--borda);
  border-radius: 16px;
  background: var(--elevado);
  box-shadow: var(--sombra);
}

.janela-atalho header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 13px 9px;
  border-bottom: 1px solid var(--borda);
}

.janela-atalho header .titulo {
  font-size: 13px;
  font-weight: 650;
}

.janela-atalho header .para {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11.5px;
  color: var(--fraco);
}

.janela-atalho .fechar {
  border: 0;
  background: transparent;
  color: var(--fraco);
  font-size: 17px;
  line-height: 1;
  cursor: pointer;
  padding: 2px 4px;
}

.janela-atalho .fechar:hover { color: var(--texto); }

.janela-atalho .procura { padding: 9px 11px; }

.janela-atalho .procura input {
  width: 100%;
  height: 34px;
  padding: 0 11px;
  border: 1px solid var(--borda);
  border-radius: 10px;
  background: var(--fundo);
  color: var(--texto);
  font-family: var(--fonte);
  font-size: 13px;
  outline: none;
}

.janela-atalho .procura input:focus { border-color: var(--violeta); }

.janela-atalho .lista {
  flex: 1;
  overflow-y: auto;
  padding: 0 7px 7px;
}

.janela-atalho .item {
  display: block;
  width: 100%;
  text-align: left;
  border: 0;
  border-radius: 11px;
  padding: 8px 9px;
  background: transparent;
  color: inherit;
  font-family: var(--fonte);
  cursor: pointer;
}

.janela-atalho .item:hover,
.janela-atalho .item[data-marcado="sim"] {
  background: color-mix(in srgb, var(--violeta) 10%, transparent);
}

.janela-atalho .item .linha {
  display: flex;
  align-items: center;
  gap: 6px;
}

.janela-atalho .item .nome {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.8px;
  font-weight: 600;
}

.janela-atalho .item .previa {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-top: 2px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--fraco);
  white-space: pre-wrap;
}

.etiqueta {
  flex-shrink: 0;
  border-radius: 999px;
  padding: 1px 7px;
  font-size: 10px;
  font-weight: 600;
  background: var(--superficie);
  color: var(--suave);
  border: 1px solid var(--borda);
}

.etiqueta.canal {
  background: color-mix(in srgb, var(--violeta) 12%, transparent);
  border-color: transparent;
  color: var(--violeta);
}

/* O que a inserção **não** preenche. Cor de aviso, não de erro. */
.etiqueta.falta {
  background: color-mix(in srgb, var(--atencao) 14%, transparent);
  border-color: transparent;
  color: var(--atencao);
}

.janela-atalho .vazio {
  padding: 26px 16px;
  text-align: center;
  font-size: 12.5px;
  color: var(--fraco);
}

.janela-atalho footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-top: 1px solid var(--borda);
  font-size: 11px;
  color: var(--fraco);
}

.janela-atalho footer .dica { flex: 1; }

.janela-atalho footer button {
  border: 0;
  background: transparent;
  color: var(--violeta);
  font-family: var(--fonte);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
}

.janela-atalho footer button:hover { text-decoration: underline; }

/* ---------- o aviso depois de colar ---------- */

.aviso-atalho {
  position: fixed;
  z-index: 2147483002;
  max-width: 300px;
  padding: 9px 13px;
  border-radius: 11px;
  background: var(--elevado);
  border: 1px solid var(--borda);
  box-shadow: var(--sombra);
  font-family: var(--fonte);
  font-size: 12px;
  line-height: 1.45;
  color: var(--texto);
}

.aviso-atalho.ruim { border-color: var(--perigo); color: var(--perigo); }
.aviso-atalho.atencao { border-color: var(--atencao); }
`;
})();
