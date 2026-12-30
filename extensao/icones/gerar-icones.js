/**
 * Gera os PNGs do ícone da extensão, do mesmo desenho do ícone da plataforma.
 *
 *   node extensao/icones/gerar-icones.js [pasta de saída]
 *
 * O Chrome não aceita SVG em `icons` do manifesto. Quem pinta o PNG é o
 * navegador que já está no computador (Edge ou Chrome), sem abrir janela:
 * nenhuma dependência nova, e a curva sai igual à da tela.
 *
 * Em 16 pixels o sorriso vira borrão. Ali a marca é só a plaquinha com os
 * dois olhos, um pouco maiores.
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const TAMANHOS = [16, 32, 48, 128];

const DESTINO = process.argv[2] ? path.resolve(process.argv[2]) : __dirname;

const NAVEGADORES = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
];

function desenho(n) {
  const mini = n <= 16;
  const olho = (x) =>
    mini
      ? `<rect x="${x}" y="24" width="6" height="8" rx="1.6" fill="#FFF"/>`
      : `<rect x="${x}" y="25.4" width="2.6" height="5" rx="1.6" fill="#FFF"/>`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${n}" height="${n}" style="display:block">`,
    `<rect width="64" height="64" rx="${mini ? 14 : 17}" fill="#59327A"/>`,
    mini
      ? `<rect x="5" y="18" width="54" height="28" rx="11" fill="#A543FA"/>`
      : `<rect x="8" y="20.5" width="48" height="23" rx="9" fill="#A543FA"/>`,
    mini ? olho(18) + olho(46) : olho(21.6) + olho(50),
    mini
      ? ""
      : `<path d="M24.5 35.4Q36.6 41.9 48.8 35.4" fill="none" stroke="#59327A" stroke-width="${n <= 32 ? 3.2 : 2.4}" stroke-linecap="round"/>`,
    `</svg>`,
  ].join("");
}

const navegador = NAVEGADORES.find((n) => fs.existsSync(n));

if (!navegador) {
  console.error("Não achei o Edge nem o Chrome neste computador.");
  process.exit(1);
}

const oficina = fs.mkdtempSync(path.join(os.tmpdir(), "cw-icones-"));

for (const n of TAMANHOS) {
  const pagina = path.join(oficina, `${n}.html`);
  const imagem = path.join(oficina, `icone-${n}.png`);

  fs.writeFileSync(pagina, `<!doctype html><style>html,body{margin:0;background:transparent}</style>${desenho(n)}`);

  spawnSync(
    navegador,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      `--user-data-dir=${path.join(oficina, "perfil")}`,
      `--window-size=${n},${n}`,
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--default-background-color=00000000",
      `--screenshot=${imagem}`,
      `file:///${pagina.replace(/\\/g, "/")}`,
    ],
    { timeout: 20000 }
  );

  if (!fs.existsSync(imagem)) {
    console.error(`O ícone de ${n} não saiu.`);
    process.exitCode = 1;
    continue;
  }

  fs.copyFileSync(imagem, path.join(DESTINO, `icone-${n}.png`));
  console.log(`  icone-${n}.png`);
}

/* O navegador pode segurar o perfil por um instante: sobra só uma pasta temporária. */
try {
  fs.rmSync(oficina, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
} catch {}
