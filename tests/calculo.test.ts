import assert from "node:assert/strict";
import { test } from "node:test";

import {
  aliquotaEfetiva,
  calcular,
  compararPerfis,
} from "../src/motor/calculo.js";
import { aliquotaDoAno } from "../src/motor/tabelas.js";

const base = {
  ano: 2027,
  faturamentoMensal: 15000,
  comprasComNotaMensal: 6000,
  reducaoPercentual: 0 as const,
};

test("alíquota de 2027 é oficial: CBS 10,4% + IBS 0,1% = 10,5%", () => {
  const a = aliquotaDoAno(2027);
  assert.equal(a.tipo, "oficial");
  assert.equal(a.cbsPercentual, 10.4);
  assert.equal(a.ibsPercentual, 0.1);
  assert.equal(a.totalPercentual, 10.5);
});

test("anos futuros são rotulados como estimativa, nunca oficial", () => {
  for (const ano of [2028, 2029, 2030, 2031, 2032, 2033]) {
    assert.equal(aliquotaDoAno(ano).tipo, "estimativa", `ano ${ano}`);
  }
});

test("ano fora da transição lança erro", () => {
  assert.throws(() => aliquotaDoAno(2040));
});

test("redução de 60% paga 40% da alíquota (exemplo oficial de 2027: 4,20%)", () => {
  assert.equal(aliquotaEfetiva(10.5, 60), 4.2);
  assert.equal(aliquotaEfetiva(10.5, 30), 7.35);
  assert.equal(aliquotaEfetiva(10.5, 100), 0);
});

test("regime regular: débito menos crédito (15.000 − 6.000) × 10,5% = 945", () => {
  const r = calcular({ ...base, perfil: "regime-regular" });
  assert.equal(r.impostoMensal, 945);
  assert.equal(r.creditoTransferidoAoCliente, 1575);
  assert.equal(r.aliquotaEfetivaPercentual, 10.5);
});

test("regime regular com redução de 60%: (15.000 − 6.000) × 4,2% = 378", () => {
  const r = calcular({ ...base, perfil: "regime-regular", reducaoPercentual: 60 });
  assert.equal(r.impostoMensal, 378);
});

test("compras maiores que o faturamento não geram imposto negativo", () => {
  const r = calcular({
    ...base,
    perfil: "regime-regular",
    comprasComNotaMensal: 20000,
  });
  assert.equal(r.impostoMensal, 0);
});

test("MEI paga fixo e não transfere crédito", () => {
  const r = calcular({ ...base, perfil: "mei" });
  assert.equal(r.impostoMensal, 90);
  assert.equal(r.creditoTransferidoAoCliente, 0);
});

test("nanoempreendedor dentro do teto não paga IBS/CBS", () => {
  const r = calcular({
    ...base,
    perfil: "nanoempreendedor",
    faturamentoMensal: 3000, // 36.000/ano < 40.500
  });
  assert.equal(r.impostoMensal, 0);
  assert.ok(r.observacoes.some((o) => o.includes("dispensado")));
});

test("nanoempreendedor acima do teto recebe alerta, não número inventado", () => {
  const r = calcular({ ...base, perfil: "nanoempreendedor" }); // 180.000/ano
  assert.equal(r.impostoMensal, 0);
  assert.ok(r.observacoes.some((o) => o.includes("passa do teto")));
});

test("Simples puro: DAS de 6% sobre 15.000 = 900; crédito do cliente é a parcela da guia", () => {
  const r = calcular({ ...base, perfil: "simples-puro", aliquotaDasPercentual: 6 });
  assert.equal(r.impostoMensal, 900);
  assert.equal(r.creditoTransferidoAoCliente, 139.5); // 15,5% de 900
});

test("Simples híbrido transfere crédito cheio, maior que o do Simples puro", () => {
  const puro = calcular({ ...base, perfil: "simples-puro", aliquotaDasPercentual: 6 });
  const hibrido = calcular({
    ...base,
    perfil: "simples-hibrido",
    aliquotaDasPercentual: 6,
  });
  assert.equal(hibrido.creditoTransferidoAoCliente, 1575);
  assert.ok(
    hibrido.creditoTransferidoAoCliente > puro.creditoTransferidoAoCliente,
  );
  // DAS sem IBS/CBS (900 × 84,5% = 760,50) + (15.000−6.000) × 10,5% (945)
  assert.equal(hibrido.impostoMensal, 1705.5);
});

test("alíquota informada pela pessoa vira premissa estimativa rotulada", () => {
  const r = calcular({
    ...base,
    perfil: "regime-regular",
    aliquotaTotalPercentual: 26.5,
  });
  const premissa = r.premissas.find((p) => p.descricao.includes("26,50%"));
  assert.ok(premissa);
  assert.equal(premissa.tipo, "estimativa");
});

test("entradas inválidas lançam erro", () => {
  assert.throws(() =>
    calcular({ ...base, perfil: "mei", faturamentoMensal: -1 }),
  );
  assert.throws(() =>
    calcular({ ...base, perfil: "mei", aliquotaTotalPercentual: 101 }),
  );
});

test("compararPerfis devolve os cinco perfis", () => {
  const resultados = compararPerfis(base);
  assert.equal(resultados.length, 5);
  assert.deepEqual(
    resultados.map((r) => r.perfil),
    ["nanoempreendedor", "mei", "simples-puro", "simples-hibrido", "regime-regular"],
  );
});
