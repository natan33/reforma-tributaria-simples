/**
 * Tela do site: liga o formulário ao motor de cálculo (src/motor).
 * Sem backend, sem cadastro, sem guardar número nenhum — tudo no navegador.
 */

import {
  calcular,
  compararPerfis,
  ROTULOS_PERFIL,
  type EntradaCalculo,
  type Perfil,
  type ResultadoCalculo,
} from "./motor/calculo.js";
import { ALERTAS_ANTI_GOLPE, CHECKLISTS } from "./motor/checklist.js";
import {
  ALIQUOTAS_POR_ANO,
  REDUCOES,
  type ReducaoPercentual,
} from "./motor/tabelas.js";

function elemento<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Elemento não encontrado: ${id}`);
  return el as T;
}

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function numeroDoCampo(id: string): number | undefined {
  const valor = elemento<HTMLInputElement>(id).value.trim();
  if (valor === "") return undefined;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : undefined;
}

function montarOpcoes(): void {
  const perfil = elemento<HTMLSelectElement>("perfil");
  for (const [valor, rotulo] of Object.entries(ROTULOS_PERFIL)) {
    perfil.add(new Option(rotulo, valor));
  }
  perfil.value = "simples-puro";

  const ano = elemento<HTMLSelectElement>("ano");
  for (const a of ALIQUOTAS_POR_ANO) {
    const selo = a.tipo === "oficial" ? "oficial" : "estimativa";
    ano.add(
      new Option(
        `${a.ano} — IBS+CBS de ${a.totalPercentual.toFixed(1).replace(".", ",")}% (${selo})`,
        String(a.ano),
      ),
    );
  }
  ano.value = "2027";

  const reducao = elemento<HTMLSelectElement>("reducao");
  for (const r of REDUCOES) {
    reducao.add(new Option(r.rotulo, String(r.percentual)));
  }
}

function lerEntrada(): Omit<EntradaCalculo, "perfil"> & { perfil: Perfil } {
  return {
    perfil: elemento<HTMLSelectElement>("perfil").value as Perfil,
    ano: Number(elemento<HTMLSelectElement>("ano").value),
    faturamentoMensal: numeroDoCampo("faturamento") ?? 0,
    comprasComNotaMensal: numeroDoCampo("compras") ?? 0,
    reducaoPercentual: Number(
      elemento<HTMLSelectElement>("reducao").value,
    ) as ReducaoPercentual,
    aliquotaTotalPercentual: numeroDoCampo("aliquota-total"),
    aliquotaDasPercentual: numeroDoCampo("aliquota-das"),
    dasMeiMensal: numeroDoCampo("das-mei"),
  };
}

function selo(tipo: "oficial" | "estimativa"): string {
  return `<span class="selo ${tipo}">${tipo}</span>`;
}

function mostrarResultado(r: ResultadoCalculo): void {
  const premissas = r.premissas
    .map(
      (p) =>
        `<li>${selo(p.tipo)} ${p.descricao}<br /><small>Fonte: ${p.fonte}</small></li>`,
    )
    .join("");
  const observacoes = r.observacoes.map((o) => `<li>${o}</li>`).join("");

  elemento("resultado").innerHTML = `
    <p>Para <strong>${ROTULOS_PERFIL[r.perfil]}</strong> em ${r.ano}, a estimativa é:</p>
    <p class="valor">${moeda.format(r.impostoMensal)}<small> /mês</small></p>
    <p>${r.percentualDoFaturamento.toFixed(2).replace(".", ",")}% do faturamento ·
       crédito que seu cliente aproveita: <strong>${moeda.format(r.creditoTransferidoAoCliente)}</strong></p>
    <h3>Premissas usadas</h3>
    <ul>${premissas}</ul>
    <h3>Para entender a conta</h3>
    <ul>${observacoes}</ul>
    <p class="nota">Simulação educativa — não é apuração oficial nem consultoria. Confira com seu contador.</p>
  `;
}

function mostrarComparativo(
  resultados: ResultadoCalculo[],
  perfilEscolhido: Perfil,
): void {
  const corpo = elemento<HTMLTableElement>("comparativo").querySelector("tbody");
  if (!corpo) return;
  corpo.innerHTML = resultados
    .map(
      (r) => `
      <tr${r.perfil === perfilEscolhido ? ' class="destaque"' : ""}>
        <td>${ROTULOS_PERFIL[r.perfil]}</td>
        <td>${moeda.format(r.impostoMensal)}</td>
        <td>${r.percentualDoFaturamento.toFixed(2).replace(".", ",")}%</td>
        <td>${moeda.format(r.creditoTransferidoAoCliente)}</td>
      </tr>`,
    )
    .join("");
}

function mostrarChecklist(perfil: Perfil): void {
  elemento("checklist").innerHTML = CHECKLISTS[perfil]
    .map(
      (item, i) => `
      <li>
        <label>
          <input type="checkbox" id="check-${perfil}-${i}" />
          ${item.titulo}
        </label>
        <p>${item.detalhe}</p>
        <p class="prazo">Quando: ${item.prazo}</p>
      </li>`,
    )
    .join("");
}

function mostrarAntiGolpe(): void {
  elemento("anti-golpe").innerHTML = ALERTAS_ANTI_GOLPE.map(
    (a) => `
    <article class="alerta">
      <h3>${a.titulo}</h3>
      <p>${a.detalhe}</p>
    </article>`,
  ).join("");
}

function atualizar(): void {
  const entrada = lerEntrada();
  try {
    mostrarResultado(calcular(entrada));
    const { perfil, ...semPerfil } = entrada;
    mostrarComparativo(compararPerfis(semPerfil), perfil);
  } catch (erro) {
    elemento("resultado").innerHTML = `<p><strong>Confira os números:</strong> ${
      erro instanceof Error ? erro.message : "entrada inválida"
    }</p>`;
  }
  mostrarChecklist(entrada.perfil);
}

montarOpcoes();
mostrarAntiGolpe();
atualizar();

elemento<HTMLFormElement>("form-calculadora").addEventListener("submit", (e) => {
  e.preventDefault();
  atualizar();
});
elemento<HTMLSelectElement>("perfil").addEventListener("change", atualizar);
elemento<HTMLSelectElement>("ano").addEventListener("change", atualizar);
