import assert from "node:assert/strict";
import { test } from "node:test";
import { planoOrientacao } from "../src/motor/orientacao.js";

test("nano dentro do teto: 3 mil/mês não precisa formalizar", () => {
  const plano = planoOrientacao("nanoempreendedor", 3000);
  assert.match(plano.titulo, /dentro do limite/);
});

test("nano acima do teto e dentro do MEI: 4.500/mês orienta MEI", () => {
  const plano = planoOrientacao("nanoempreendedor", 4500);
  assert.match(plano.titulo, /MEI/);
  assert.ok(plano.linhas.some((l) => l.includes("SEBRAE")));
});

test("nano acima do MEI: 7 mil/mês orienta contador/Simples", () => {
  const plano = planoOrientacao("nanoempreendedor", 7000);
  assert.match(plano.titulo, /contador/);
  assert.ok(plano.linhas.some((l) => l.includes("malha fina")));
});

test("MEI acima do limite recebe alerta de desenquadramento", () => {
  const plano = planoOrientacao("mei", 7000);
  assert.match(plano.titulo, /passam do limite do MEI/);
});

test("MEI dentro do limite segue pagando a guia", () => {
  const plano = planoOrientacao("mei", 5000);
  assert.match(plano.titulo, /continue no MEI/);
});

test("fronteiras exatas das faixas", () => {
  // 40.500/ano = 3.375/mês; 81.000/ano = 6.750/mês.
  assert.match(planoOrientacao("nanoempreendedor", 3375).titulo, /dentro do limite/);
  assert.match(planoOrientacao("nanoempreendedor", 3376).titulo, /MEI/);
  assert.match(planoOrientacao("nanoempreendedor", 6750).titulo, /MEI/);
  assert.match(planoOrientacao("nanoempreendedor", 6751).titulo, /contador/);
});
