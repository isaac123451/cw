/*
  A previsão do mês com as situações (15/12/2026) — as regras de
  `lib/models/previsaoDoMes.ts`, sem banco e sem IA.

    npm run check:previsao-do-mes
*/
import assert from "node:assert/strict";
import { aplicarSituacoes, assuntosEmAlta, comoSeSaiu, conferirLeitura, contaDoMes, limitarEfeito, type SituacaoView } from "../lib/models/previsaoDoMes";

let ok = 0;
function caso(nome: string, f: () => void) {
  f();
  ok += 1;
  console.log(`  ✓ ${nome}`);
}

/* 20 por mês de jan a nov, 8 até o dia 15 de dezembro. */
const dias: string[] = [];
for (let m = 1; m <= 11; m++) for (let d = 1; d <= 20; d++) dias.push(`2026-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
for (let d = 1; d <= 8; d++) dias.push(`2026-12-${String(d * 2 - 1).padStart(2, "0")}`);
const conta = contaDoMes(dias, "2026-12-15");

const sit = (efeito: number, extra: Partial<SituacaoView> = {}): SituacaoView => ({ id: String(Math.random()), titulo: "x", detalhe: "", tipo: "continua", efeito, origem: "ia", estado: "ativa", casos: [], ...extra });

caso("a conta é a do Plano: o que chegou mais o resto no ritmo da previsão", () => {
  assert.equal(conta.ateHoje, 8);
  assert.equal(conta.mediaRecente, 20);
  assert.equal(conta.conta, 8 + Math.round((20 * 16) / 31));
  assert.equal(conta.restoPrevisto, conta.conta - 8);
  assert.equal(conta.esperadoAteHoje, 10);
});

caso("sem situação, o número é o da conta", () => {
  const p = aplicarSituacoes(conta, []);
  assert.equal(p.total, conta.conta);
  assert.equal(p.efeito, 0);
});

caso("situação que continua soma; a descartada não conta", () => {
  const p = aplicarSituacoes(conta, [sit(3), sit(5, { estado: "descartada" })]);
  assert.equal(p.total, conta.conta + 3);
  assert.equal(p.min, conta.min + 3);
});

caso("nunca abaixo do que já chegou, mesmo com efeito negativo grande", () => {
  const p = aplicarSituacoes(conta, [sit(-100, { tipo: "resolvida" }), sit(-100, { tipo: "resolvida" })]);
  assert.equal(p.total, conta.ateHoje);
});

caso("efeito tem teto: no máximo o dobro do resto previsto", () => {
  assert.equal(limitarEfeito(999, conta), conta.restoPrevisto * 2);
  assert.equal(limitarEfeito(-999, conta), -conta.restoPrevisto);
});

caso("a leitura da IA é conferida: tipo, IDs do mês, pontual sem efeito, evidência", () => {
  const ids = new Set(["111", "222", "333"]);
  const r = conferirLeitura(
    {
      resumo: "  ok  ",
      situacoes: [
        { titulo: "Reajuste", detalhe: "", tipo: "continua", efeito: 3, casos: ["ID 111", "222", "999"], nps: 0 },
        { titulo: "Queda do dia 10", detalhe: "", tipo: "pontual", efeito: 4, casos: ["111", "222"], nps: 3 },
        { titulo: "Um caso só", detalhe: "", tipo: "continua", efeito: 2, casos: ["333"], nps: 0 },
        { titulo: "Um caso e o NPS", detalhe: "", tipo: "continua", efeito: 2, casos: ["333"], nps: 2 },
        { titulo: "Inventada", detalhe: "", tipo: "qualquer", efeito: 2, casos: [] },
        { titulo: "Resolvida para cima", detalhe: "", tipo: "resolvida", efeito: 2, casos: ["111", "222"] },
      ],
    },
    conta,
    ids
  );
  assert.equal(r.resumo, "ok");
  assert.deepEqual(r.situacoes.map((s) => s.titulo), ["Reajuste", "Queda do dia 10", "Um caso só", "Um caso e o NPS", "Resolvida para cima"]);
  assert.deepEqual(r.situacoes[0].casos, ["111", "222"]);
  assert.equal(r.situacoes[0].efeito, 3);
  assert.equal(r.situacoes[1].efeito, 0, "pontual: as reclamações já chegaram");
  assert.equal(r.situacoes[2].efeito, 0, "um caso solto não mexe no número");
  assert.equal(r.situacoes[3].efeito, 2, "um caso com dois detratores falando dele mexe");
  assert.equal(r.situacoes[4].efeito, 0, "resolvida não sobe");
});

caso("assunto acima do normal: 3 ou mais, e o dobro do esperado até o dia", () => {
  const rec = [
    ...Array.from({ length: 6 }, (_, i) => ({ dia: `2026-0${6 + (i % 4)}-10`, categoria: "Cobrança" })),
    { dia: "2026-12-02", categoria: "Cobrança", idRa: "1" },
    { dia: "2026-12-05", categoria: "Cobrança", idRa: "2" },
    { dia: "2026-12-09", categoria: "Cobrança", idRa: "3" },
    { dia: "2026-12-03", categoria: "Suporte", idRa: "4" },
  ];
  const a = assuntosEmAlta(rec, "2026-12-15");
  assert.equal(a.length, 1);
  assert.equal(a[0].categoria, "Cobrança");
  assert.equal(a[0].noMes, 3);
  assert.deepEqual(a[0].casos, ["1", "2", "3"]);
});

caso("no fim do mês, o erro das leituras: só a conta contra a conta com situações", () => {
  const r = comoSeSaiu(
    [
      { dia: "2026-11-10", ateHoje: 5, conta: 18, comSituacoes: 21 },
      { dia: "2026-11-20", ateHoje: 12, conta: 19, comSituacoes: 22 },
    ],
    22
  )!;
  assert.equal(r.erroDaConta, 3.5);
  assert.equal(r.erroComSituacoes, 0.5);
  assert.equal(comoSeSaiu([], 10), null);
});

console.log(`\n  ${ok} verificações da previsão do mês passaram.\n`);
