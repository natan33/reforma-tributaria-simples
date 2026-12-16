/**
 * Tela do site: fluxo simples em passos, uma pergunta por tela, pensado
 * para quem não é da área e está no celular.
 *
 *   Pergunta 1: Quem é você? (botões grandes, tocar já avança)
 *   Pergunta 2: Quanto você vende por mês?
 *   Pergunta 3: Quanto você gasta comprando com nota? (só Simples,
 *               empresa maior e quem não sabe — vira desconto/crédito)
 *   Resultado:  número grande + frase simples; checklist, anti-golpe,
 *               comparativo e ajustes ficam recolhidos depois dele.
 *
 * Sem backend, sem cadastro, sem guardar número nenhum — tudo no navegador.
 * A conta em si é do motor puro (src/motor), que não muda aqui.
 */

import {
  calcular,
  compararPerfis,
  type EntradaCalculo,
  type Perfil,
  type ResultadoCalculo,
} from "./motor/calculo.js";
import { ALERTAS_ANTI_GOLPE, CHECKLISTS } from "./motor/checklist.js";
import {
  EXEMPLOS_ORIENTACAO,
  PAGAR_MENOS_DO_JEITO_CERTO,
  QUEM_PROCURAR_E_COMO_PAGAR,
  planoOrientacao,
} from "./motor/orientacao.js";
import {
  ALIQUOTAS_POR_ANO,
  REDUCOES,
  TETO_NANOEMPREENDEDOR_ANUAL,
  type ReducaoPercentual,
} from "./motor/tabelas.js";

/** O que a pessoa pode responder na pergunta 1 (híbrido não é pergunta: é comparação). */
type Escolha = "nanoempreendedor" | "mei" | "simples-puro" | "regime-regular" | "nao-sei";

interface Estado {
  escolha: Escolha | null;
  vendas: number | null;
  gastosComNota: number | null;
  /** Ajustes que só aparecem recolhidos, depois do resultado. */
  ano: number;
  reducaoPercentual: ReducaoPercentual;
  aliquotaTotalPercentual?: number;
  aliquotaDasPercentual: number;
  dasMeiMensal: number;
}

const estado: Estado = {
  escolha: null,
  vendas: null,
  gastosComNota: null,
  ano: 2027,
  reducaoPercentual: 0,
  aliquotaDasPercentual: 6,
  dasMeiMensal: 90,
};

const fluxo = document.getElementById("fluxo") as HTMLElement;

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});
const moedaCentavos = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

/**
 * Escapa texto antes de entrar no innerHTML. Hoje todo texto interpolado é
 * interno (motor/checklist) ou número formatado — a entrada digitada nunca
 * volta como texto —, mas escapar mantém isso seguro se um dia entrar
 * texto de fora (ex.: nome de produto, parâmetro de URL).
 */
function esc(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function pct(valor: number): string {
  return `${valor.toFixed(2).replace(".", ",").replace(/,?0+$/, "")}%`;
}

/**
 * Lê valor digitado do jeito que brasileiro escreve: "50.000", "50.000,50",
 * "50000", "R$ 5 mil". Devolve null se não der para entender.
 */
function lerValor(texto: string): number | null {
  let t = texto.trim().toLowerCase().replace(/r\$/g, "").trim();
  if (t === "") return null;
  let multiplicador = 1;
  if (t.endsWith("mil")) {
    multiplicador = 1000;
    t = t.slice(0, -3).trim();
  }
  t = t.replace(/\s/g, "");
  if (t.includes(",")) {
    t = t.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, "");
  }
  const numero = Number(t);
  if (!Number.isFinite(numero) || numero < 0) return null;
  const valor = numero * multiplicador;
  // Teto de sanidade: acima de R$ 1 bilhão/mês é erro de digitação, não venda.
  if (valor > 1_000_000_000) return null;
  return valor;
}

function valorParaCampo(valor: number): string {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

/** Quantas perguntas a pessoa vai responder (depende da pergunta 1). */
function totalPerguntas(): number | null {
  if (estado.escolha === null) return null;
  return estado.escolha === "nanoempreendedor" || estado.escolha === "mei" ? 2 : 3;
}

function progresso(atual: number): string {
  const total = totalPerguntas();
  const texto = total === null ? `Pergunta ${atual}` : `Pergunta ${atual} de ${total}`;
  const largura = total === null ? 33 : Math.round((atual / total) * 100);
  return `
    <p class="progresso-texto">${texto}</p>
    <div class="progresso" aria-hidden="true"><span class="largura-${largura}"></span></div>`;
}

function focarPergunta(): void {
  fluxo.querySelector<HTMLElement>("[data-foco]")?.focus();
  window.scrollTo({ top: 0 });
}

/* ------------------------------------------------------------------ */
/* Pergunta 1 — Quem é você?                                           */
/* ------------------------------------------------------------------ */

const OPCOES: { valor: Escolha; titulo: string; detalhe: string }[] = [
  {
    valor: "nanoempreendedor",
    titulo: "Vendo por conta própria, sem CNPJ",
    detalhe: "Baleiro, feirante, quem vende pelo WhatsApp…",
  },
  {
    valor: "mei",
    titulo: "Sou MEI",
    detalhe: "Pago aquela guia fixa todo mês (DAS-MEI).",
  },
  {
    valor: "simples-puro",
    titulo: "Minha empresa é do Simples Nacional",
    detalhe: "Pago uma guia única, o DAS.",
  },
  {
    valor: "regime-regular",
    titulo: "Empresa maior — Lucro Presumido ou Real",
    detalhe: "Não é MEI nem Simples.",
  },
];

function mostrarPergunta1(): void {
  fluxo.innerHTML = `
    ${progresso(1)}
    <h2 data-foco tabindex="-1">Quem é você?</h2>
    <p class="ajuda">Toque na opção que parece com você. Não precisa acertar o nome bonito.</p>
    <div class="opcoes">
      ${OPCOES.map(
        (o) => `
        <button type="button" class="opcao" data-escolha="${o.valor}">
          <strong>${esc(o.titulo)}</strong>
          <span>${esc(o.detalhe)}</span>
        </button>`,
      ).join("")}
    </div>
    <button type="button" class="botao-texto" data-escolha="nao-sei">
      Não sei como pago imposto hoje
    </button>`;

  fluxo.querySelectorAll<HTMLButtonElement>("[data-escolha]").forEach((botao) => {
    botao.addEventListener("click", () => {
      estado.escolha = botao.dataset.escolha as Escolha;
      mostrarPergunta2();
    });
  });
  focarPergunta();
}

/* ------------------------------------------------------------------ */
/* Perguntas 2 e 3 — valores                                           */
/* ------------------------------------------------------------------ */

interface PerguntaValor {
  numero: number;
  titulo: string;
  ajuda: string;
  rotuloCampo: string;
  placeholder: string;
  exemplos: { rotulo: string; valor: number }[];
  textoBotao: string;
  valorAtual: number | null;
  aceitarZero: boolean;
  mensagemErro: string;
  aoContinuar: (valor: number) => void;
  aoVoltar: () => void;
}

function mostrarPerguntaValor(p: PerguntaValor): void {
  fluxo.innerHTML = `
    ${progresso(p.numero)}
    <h2 data-foco tabindex="-1">${p.titulo}</h2>
    <p class="ajuda">${p.ajuda}</p>
    <form id="form-valor" novalidate>
      <label class="rotulo-campo" for="campo-valor">${p.rotuloCampo}</label>
      <div class="campo-dinheiro">
        <span aria-hidden="true">R$</span>
        <input id="campo-valor" name="valor" type="text" inputmode="decimal"
               autocomplete="off" maxlength="20" placeholder="${p.placeholder}"
               value="${p.valorAtual === null ? "" : valorParaCampo(p.valorAtual)}"
               aria-describedby="erro-valor" />
      </div>
      <p id="erro-valor" class="erro" role="alert" hidden></p>
      <p class="ajuda">Ou toque num exemplo:</p>
      <div class="exemplos">
        ${p.exemplos
          .map(
            (e) =>
              `<button type="button" class="exemplo" data-valor="${e.valor}">${esc(e.rotulo)}</button>`,
          )
          .join("")}
      </div>
      <button type="submit" class="botao-grande">${p.textoBotao}</button>
    </form>
    <button type="button" class="botao-voltar" id="voltar">← Voltar</button>`;

  const campo = fluxo.querySelector<HTMLInputElement>("#campo-valor")!;
  const erro = fluxo.querySelector<HTMLElement>("#erro-valor")!;

  fluxo.querySelectorAll<HTMLButtonElement>(".exemplo").forEach((botao) => {
    botao.addEventListener("click", () => {
      campo.value = valorParaCampo(Number(botao.dataset.valor));
      erro.hidden = true;
      campo.removeAttribute("aria-invalid");
      fluxo.querySelector<HTMLButtonElement>(".botao-grande")?.focus();
    });
  });

  fluxo.querySelector("#form-valor")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const valor = lerValor(campo.value);
    if (valor === null || (!p.aceitarZero && valor === 0)) {
      erro.textContent = p.mensagemErro;
      erro.hidden = false;
      campo.setAttribute("aria-invalid", "true");
      campo.focus();
      return;
    }
    p.aoContinuar(valor);
  });

  fluxo.querySelector("#voltar")?.addEventListener("click", p.aoVoltar);
  focarPergunta();
}

function mostrarPergunta2(): void {
  mostrarPerguntaValor({
    numero: 2,
    titulo: "Quanto você vende por mês?",
    ajuda:
      "Some tudo que entra das suas vendas num mês normal, mais ou menos. " +
      "Não precisa ser exato — é uma conta de exemplo. Exemplo: quem vende " +
      "R$ 50 mil no mês escreve <strong>50.000</strong>.",
    rotuloCampo: "Vendo por mês, mais ou menos:",
    placeholder: "Ex.: 5.000",
    exemplos: [
      { rotulo: "R$ 3 mil", valor: 3000 },
      { rotulo: "R$ 4.500", valor: 4500 },
      { rotulo: "R$ 7 mil", valor: 7000 },
      { rotulo: "R$ 15 mil", valor: 15000 },
      { rotulo: "R$ 50 mil", valor: 50000 },
    ],
    textoBotao:
      totalPerguntas() === 2 ? "VER QUANTO VOU PAGAR ✓" : "Continuar →",
    valorAtual: estado.vendas,
    aceitarZero: false,
    mensagemErro:
      "Escreva quanto você vende por mês, só o número. Exemplo: 5.000 — ou toque num exemplo abaixo.",
    aoContinuar: (valor) => {
      estado.vendas = valor;
      if (totalPerguntas() === 2) mostrarResultado();
      else mostrarPergunta3();
    },
    aoVoltar: mostrarPergunta1,
  });
}

function mostrarPergunta3(): void {
  const ajuda =
    estado.escolha === "simples-puro"
      ? "Na guia normal do Simples, esse gasto <strong>não</strong> desconta nada. " +
        "Perguntamos porque existe outra opção — pagar o imposto novo por fora da guia — " +
        "em que comprar com nota vira desconto. A gente mostra as duas no resultado."
      : "Isso importa porque, no imposto novo, o que você compra <strong>com nota</strong> " +
        "vira <strong>desconto</strong> no imposto que você paga. Compra sem nota não desconta. " +
        "Some mercadoria, material, serviços de outras empresas… num mês normal.";
  mostrarPerguntaValor({
    numero: 3,
    titulo: "Quanto você gasta por mês comprando com nota?",
    ajuda,
    rotuloCampo: "Gasto por mês comprando com nota, mais ou menos:",
    placeholder: "Ex.: 2.000",
    exemplos: [
      { rotulo: "Não compro com nota", valor: 0 },
      { rotulo: "R$ 2 mil", valor: 2000 },
      { rotulo: "R$ 6 mil", valor: 6000 },
      { rotulo: "R$ 12 mil", valor: 12000 },
    ],
    textoBotao: "VER QUANTO VOU PAGAR ✓",
    valorAtual: estado.gastosComNota,
    aceitarZero: true,
    mensagemErro:
      "Escreva quanto você gasta comprando com nota. Se não compra com nota, toque em “Não compro com nota”.",
    aoContinuar: (valor) => {
      estado.gastosComNota = valor;
      mostrarResultado();
    },
    aoVoltar: mostrarPergunta2,
  });
}

/* ------------------------------------------------------------------ */
/* Resultado                                                           */
/* ------------------------------------------------------------------ */

function entradaBase(): Omit<EntradaCalculo, "perfil"> {
  return {
    ano: estado.ano,
    faturamentoMensal: estado.vendas ?? 0,
    comprasComNotaMensal: estado.gastosComNota ?? 0,
    reducaoPercentual: estado.reducaoPercentual,
    aliquotaTotalPercentual: estado.aliquotaTotalPercentual,
    aliquotaDasPercentual: estado.aliquotaDasPercentual,
    dasMeiMensal: estado.dasMeiMensal,
  };
}

const ROTULO_SIMPLES: Record<Perfil, string> = {
  nanoempreendedor: "Sem empresa (por conta própria)",
  mei: "MEI",
  "simples-puro": "Simples Nacional (guia normal)",
  "simples-hibrido": "Simples pagando o imposto novo por fora (híbrido)",
  "regime-regular": "Empresa maior (Presumido/Real)",
};

function selo(tipo: "oficial" | "estimativa"): string {
  return `<span class="selo ${tipo}">${tipo}</span>`;
}

/** A conta explicada em frases curtas, uma por perfil. */
function contaEmFrases(r: ResultadoCalculo): string[] {
  const vendas = estado.vendas ?? 0;
  const gastos = estado.gastosComNota ?? 0;
  switch (r.perfil) {
    case "nanoempreendedor": {
      const anual = vendas * 12;
      if (anual <= TETO_NANOEMPREENDEDOR_ANUAL) {
        return [
          `Você vende cerca de ${moeda.format(vendas)} por mês, ou seja, ${moeda.format(anual)} por ano.`,
          `Quem vende até ${moeda.format(TETO_NANOEMPREENDEDOR_ANUAL)} por ano, sem empresa, não paga o imposto novo (IBS/CBS) e não precisa abrir CNPJ por causa dele.`,
        ];
      }
      return [
        `Você vende cerca de ${moeda.format(vendas)} por mês, ou seja, ${moeda.format(anual)} por ano.`,
        `Isso passa do limite de ${moeda.format(TETO_NANOEMPREENDEDOR_ANUAL)} por ano de quem vende sem empresa. Acima desse limite, o caminho costuma ser virar MEI ou abrir uma empresa no Simples — veja os exemplos em “Comparar com outros tipos”, aqui embaixo.`,
      ];
    }
    case "mei":
      return [
        "O MEI paga um valor fixo por mês, venda pouco ou venda muito (respeitando o limite de faturamento do MEI).",
        `Nesta conta de exemplo usamos ${moedaCentavos.format(estado.dasMeiMensal)} por mês, já com o imposto novo dentro da guia. Confira o valor oficial de ${estado.ano} na tabela do DAS-MEI.`,
      ];
    case "simples-puro":
      return [
        `Nesta conta de exemplo, sua guia do Simples (DAS) é ${pct(estado.aliquotaDasPercentual)} do que você vende: ${pct(estado.aliquotaDasPercentual)} de ${moeda.format(vendas)} = ${moeda.format(r.impostoMensal)}.`,
        "O imposto novo já vai dentro dessa guia. Seu gasto com nota não desconta nada nela — e quem compra de você aproveita só um crédito pequeno, o que está embutido na guia.",
        "Sua guia de verdade pode ser outra porcentagem, dependendo do que sua empresa vende e do tamanho dela. Dá para ajustar em “Ver detalhes / ajustar”, aqui embaixo.",
      ];
    case "regime-regular": {
      const diferenca = Math.max(vendas - gastos, 0);
      return [
        `Você vende ${moeda.format(vendas)} e compra ${moeda.format(gastos)} com nota. A diferença é ${moeda.format(diferenca)}.`,
        `O imposto novo de ${estado.ano} nesta conta é ${pct(r.aliquotaEfetivaPercentual)} só dessa diferença: ${pct(r.aliquotaEfetivaPercentual)} de ${moeda.format(diferenca)} = ${moeda.format(r.impostoMensal)}. É por isso que comprar com nota vira desconto.`,
        "Atenção: isso é só o imposto novo (IBS/CBS). Os outros impostos da empresa (como IRPJ e CSLL) ficam fora desta conta.",
      ];
    }
    default:
      return r.observacoes.map(esc);
  }
}

/** Caixa extra do Simples: e se pagar o imposto novo por fora da guia? */
function caixaHibrido(rPuro: ResultadoCalculo): string {
  const rHibrido = calcular({ ...entradaBase(), perfil: "simples-hibrido" });
  const vendas = estado.vendas ?? 0;
  const gastos = estado.gastosComNota ?? 0;
  const porFora = Math.max(vendas - gastos, 0) * (rHibrido.aliquotaEfetivaPercentual / 100);
  const guiaSemImpostoNovo = rHibrido.impostoMensal - porFora;
  return `
    <div class="caixa">
      <h3>E se você pagasse o imposto novo por fora da guia?</h3>
      <p>
        Existe essa opção para empresa do Simples (chamam de <strong>Simples híbrido</strong>):
        a guia cairia para cerca de <strong>${moeda.format(guiaSemImpostoNovo)}</strong> e o
        imposto novo, pago por fora, seria cerca de <strong>${moeda.format(porFora)}</strong>
        (${pct(rHibrido.aliquotaEfetivaPercentual)} da diferença entre o que você vende e o que
        compra com nota). Somando as duas partes: cerca de
        <strong>${moeda.format(rHibrido.impostoMensal)} por mês</strong> nesta conta de exemplo.
      </p>
      <p>
        Em troca, quem compra de você aproveitaria um crédito cheio de
        ${moeda.format(rHibrido.creditoTransferidoAoCliente)} — na guia normal, só
        ${moeda.format(rPuro.creditoTransferidoAoCliente)}. Isso pode importar se seus clientes
        são outras empresas. A escolha é feita de <strong>1º a 31 de março de 2027</strong> e
        vale para o segundo semestre de 2027. Converse com seu contador antes de decidir.
      </p>
    </div>`;
}

function tabelaComparativo(perfilDestaque: Perfil | null): string {
  const resultados = compararPerfis(entradaBase());
  const vendas = estado.vendas ?? 0;
  const nanoAcimaDoTeto = vendas * 12 > TETO_NANOEMPREENDEDOR_ANUAL;
  const linhas = resultados
    .map((r) => {
      const nota =
        r.perfil === "nanoempreendedor" && nanoAcimaDoTeto
          ? " <small>(não vale para você: passou do limite anual)</small>"
          : "";
      return `
      <tr${r.perfil === perfilDestaque ? ' class="destaque"' : ""}>
        <td>${esc(ROTULO_SIMPLES[r.perfil])}${nota}</td>
        <td>${moeda.format(r.impostoMensal)}</td>
        <td>${pct(r.percentualDoFaturamento)}</td>
        <td>${moeda.format(r.creditoTransferidoAoCliente)}</td>
      </tr>`;
    })
    .join("");
  return `
    <div class="tabela-rolagem">
      <table>
        <thead>
          <tr>
            <th>Tipo</th>
            <th>Pagaria por mês</th>
            <th>% do que vende</th>
            <th>Crédito de quem compra de você</th>
          </tr>
        </thead>
        <tbody>${linhas}</tbody>
      </table>
    </div>
    <p class="nota">
      Cuidado ao comparar: cada linha conta uma coisa. No MEI e no Simples o valor é a guia
      inteira; na empresa maior e no híbrido, a parte do imposto novo é a diferença entre
      venda e compra com nota. Não decida só por esta tabela — fale com um contador.
    </p>`;
}

function detalhesEAjustes(r: ResultadoCalculo | null, abrir: boolean): string {
  const opcoesAno = ALIQUOTAS_POR_ANO.map((a) => {
    const tipo = a.tipo === "oficial" ? "oficial" : "estimativa";
    const selecionado = a.ano === estado.ano ? " selected" : "";
    return `<option value="${a.ano}"${selecionado}>${a.ano} — imposto novo de ${pct(a.totalPercentual)} (${tipo})</option>`;
  }).join("");
  const opcoesReducao = REDUCOES.map(
    (red) =>
      `<option value="${red.percentual}"${red.percentual === estado.reducaoPercentual ? " selected" : ""}>${esc(red.rotulo)}</option>`,
  ).join("");
  const premissas = r
    ? `<h3>Premissas desta conta (oficial × estimativa)</h3>
       <ul>${r.premissas
         .map((p) => `<li>${selo(p.tipo)} ${esc(p.descricao)}<br /><small>Fonte: ${esc(p.fonte)}</small></li>`)
         .join("")}</ul>
       <h3>Explicação completa</h3>
       <ul>${r.observacoes.map((o) => `<li>${esc(o)}</li>`).join("")}</ul>`
    : "";
  return `
    <details id="detalhes" ${abrir ? "open" : ""}>
      <summary>Ver detalhes / ajustar a conta</summary>
      <form id="form-ajustes">
        <label>
          Ano da conta
          <select id="aj-ano">${opcoesAno}</select>
        </label>
        <label>
          O que você vende tem desconto no imposto novo?
          <select id="aj-reducao">${opcoesReducao}</select>
          <small>Depende do produto/serviço. Na dúvida, deixe “sem redução” e confira com o contador.</small>
        </label>
        <label>
          Porcentagem do imposto novo (IBS+CBS) no ano (%)
          <input id="aj-aliquota" type="text" inputmode="decimal" maxlength="10" placeholder="Usar a tabela do ano"
                 value="${estado.aliquotaTotalPercentual ?? ""}" />
        </label>
        <label>
          Sua guia do Simples é quantos % do que você vende?
          <input id="aj-das" type="text" inputmode="decimal" maxlength="10" value="${valorParaCampo(estado.aliquotaDasPercentual)}" />
          <small>Exemplo editável — confira sua faixa no PGDAS-D ou com o contador.</small>
        </label>
        <label>
          Guia fixa do MEI (R$/mês)
          <input id="aj-das-mei" type="text" inputmode="decimal" maxlength="15" value="${valorParaCampo(estado.dasMeiMensal)}" />
          <small>Estimativa para 2027 — confira a tabela oficial.</small>
        </label>
        <p id="erro-ajustes" class="erro" role="alert" hidden></p>
        <button type="submit" class="botao-grande">Recalcular com esses ajustes</button>
      </form>
      ${premissas}
    </details>`;
}

function secaoChecklist(perfil: Perfil): string {
  const itens = CHECKLISTS[perfil]
    .map(
      (item, i) => `
      <li>
        <label>
          <input type="checkbox" id="check-${perfil}-${i}" />
          ${esc(item.titulo)}
        </label>
        <p>${esc(item.detalhe)}</p>
        <p class="prazo">Quando: ${esc(item.prazo)}</p>
      </li>`,
    )
    .join("");
  return `
    <section id="secao-checklist" hidden aria-labelledby="titulo-checklist">
      <h3 id="titulo-checklist" tabindex="-1">O que você precisa fazer</h3>
      <p>Marque o que já fez:</p>
      <ul class="checklist">${itens}</ul>
    </section>`;
}

function secaoAntiGolpe(): string {
  const alertas = ALERTAS_ANTI_GOLPE.map(
    (a) => `
    <article class="alerta">
      <h4>${esc(a.titulo)}</h4>
      <p>${esc(a.detalhe)}</p>
    </article>`,
  ).join("");
  return `
    <section id="secao-golpe" hidden aria-labelledby="titulo-golpe">
      <h3 id="titulo-golpe" tabindex="-1">Não caia em golpe</h3>
      <p>A reforma é assunto novo — e golpista adora assunto novo. Fique de olho:</p>
      ${alertas}
    </section>`;
}

function secaoOrientacao(): string {
  const plano = planoOrientacao(estado.escolha ?? "nao-sei", estado.vendas ?? 0);
  const lista = (itens: { titulo: string; detalhe: string }[]) =>
    itens.map((i) => `<article class="alerta neutro"><h4>${esc(i.titulo)}</h4><p>${esc(i.detalhe)}</p></article>`).join("");
  return `
    <section aria-labelledby="titulo-plano">
      <h3 id="titulo-plano">${esc(plano.titulo)}</h3>
      ${plano.linhas.map((linha) => `<p>${esc(linha)}</p>`).join("")}
    </section>
    <details>
      <summary>Exemplos para você se localizar</summary>
      ${lista(EXEMPLOS_ORIENTACAO)}
    </details>
    <details>
      <summary>Como pagar menos imposto do jeito certo</summary>
      ${lista(PAGAR_MENOS_DO_JEITO_CERTO)}
    </details>
    <details>
      <summary>Quem procurar e como pagar</summary>
      ${lista(QUEM_PROCURAR_E_COMO_PAGAR)}
    </details>`;
}

function mostrarResultado(abrirDetalhes = false): void {
  const escolha = estado.escolha;
  const vendas = estado.vendas ?? 0;
  if (escolha === null) return mostrarPergunta1();

  let cabecalho: string;
  let resultado: ResultadoCalculo | null = null;
  let perfilChecklist: Perfil | null = null;

  if (escolha === "nao-sei") {
    // Sem inventar regime: mostra exemplos rotulados com os números da pessoa.
    const exemplos = compararPerfis(entradaBase()).filter(
      (r) => r.perfil !== "simples-hibrido",
    );
    cabecalho = `
      <h2 data-foco tabindex="-1">Como você não sabe, veja exemplos com os seus números</h2>
      <p class="frase-resultado">
        Vendendo cerca de <strong>${moeda.format(vendas)} por mês</strong>, em ${estado.ano}
        você pagaria mais ou menos:
      </p>
      <div class="opcoes">
        ${exemplos
          .map((r) => {
            const nota =
              r.perfil === "nanoempreendedor" && vendas * 12 > TETO_NANOEMPREENDEDOR_ANUAL
                ? " — mas você passou do limite anual de quem vende sem empresa"
                : "";
            return `
            <div class="cartao-exemplo">
              <strong>${esc(ROTULO_SIMPLES[r.perfil])}</strong>
              <span class="valor-exemplo">${moeda.format(r.impostoMensal)}<small>/mês</small></span>
              <span>${pct(r.percentualDoFaturamento)} do que você vende${nota}</span>
            </div>`;
          })
          .join("")}
      </div>
      <p>
        Para saber em qual você está: olhe a guia que você paga todo mês (se está escrito
        DAS-MEI, você é MEI; se é DAS do Simples Nacional, você é do Simples) ou pergunte a
        um contador. Depois refaça a conta escolhendo a opção certa.
      </p>`;
  } else {
    resultado = calcular({ ...entradaBase(), perfil: escolha });
    perfilChecklist = escolha;
    const acimaDoTeto =
      escolha === "nanoempreendedor" && vendas * 12 > TETO_NANOEMPREENDEDOR_ANUAL;
    const frase = acimaDoTeto
      ? `Você vende cerca de <strong>${moeda.format(vendas)} por mês</strong> — acima do limite de quem vende sem empresa.`
      : `Você pagaria cerca de <strong>${moeda.format(resultado.impostoMensal)} por mês</strong> em ${estado.ano}, ou seja, <strong>${pct(resultado.percentualDoFaturamento)} do que você vende</strong>.`;
    cabecalho = `
      <h2 data-foco tabindex="-1">Seu resultado</h2>
      <p class="valor-grande" aria-hidden="true">${acimaDoTeto ? "—" : moeda.format(resultado.impostoMensal)}<small>${acimaDoTeto ? "" : " /mês"}</small></p>
      <p class="frase-resultado">${frase}</p>
      ${contaEmFrases(resultado).map((linha) => `<p>${linha}</p>`).join("")}
      ${escolha === "simples-puro" ? caixaHibrido(resultado) : ""}`;
  }

  fluxo.innerHTML = `
    <div aria-live="polite">
      ${cabecalho}
      <p class="disclaimer">
        Isto é uma <strong>conta de exemplo para aprender</strong> — não é apuração oficial
        nem consultoria, e não decide nada por você. Antes de decidir, confira na fonte
        oficial e fale com seu contador.
      </p>
    </div>
    <div class="acoes">
      <button type="button" class="botao-grande" id="refazer">↺ Refazer a conta</button>
      ${
        perfilChecklist
          ? `<button type="button" class="botao-grande secundario" id="abrir-checklist" aria-expanded="false" aria-controls="secao-checklist">Ver o que preciso fazer</button>`
          : ""
      }
      <button type="button" class="botao-grande secundario" id="abrir-golpe" aria-expanded="false" aria-controls="secao-golpe">Não caia em golpe</button>
    </div>
    ${secaoOrientacao()}
    ${perfilChecklist ? secaoChecklist(perfilChecklist) : ""}
    ${secaoAntiGolpe()}
    <details id="comparar">
      <summary>Comparar com outros tipos</summary>
      ${tabelaComparativo(escolha === "nao-sei" ? null : escolha)}
    </details>
    ${detalhesEAjustes(resultado, abrirDetalhes)}
    <button type="button" class="botao-voltar" id="voltar">← Voltar e mudar minhas respostas</button>`;

  fluxo.querySelector("#refazer")?.addEventListener("click", () => {
    // Refazer volta tudo ao padrão (2027, DAS de exemplo, DAS-MEI estimado),
    // para nenhum ajuste escondido contaminar a próxima conta.
    estado.escolha = null;
    estado.vendas = null;
    estado.gastosComNota = null;
    estado.ano = 2027;
    estado.reducaoPercentual = 0;
    estado.aliquotaTotalPercentual = undefined;
    estado.aliquotaDasPercentual = 6;
    estado.dasMeiMensal = 90;
    mostrarPergunta1();
  });
  fluxo.querySelector("#voltar")?.addEventListener("click", () => {
    if (totalPerguntas() === 3) mostrarPergunta3();
    else mostrarPergunta2();
  });

  const ligarAlternancia = (botaoId: string, secaoId: string, tituloId: string) => {
    const botao = fluxo.querySelector<HTMLButtonElement>(botaoId);
    const secao = fluxo.querySelector<HTMLElement>(secaoId);
    if (!botao || !secao) return;
    botao.addEventListener("click", () => {
      const abrir = secao.hidden;
      secao.hidden = !abrir;
      botao.setAttribute("aria-expanded", String(abrir));
      if (abrir) fluxo.querySelector<HTMLElement>(tituloId)?.focus();
    });
  };
  ligarAlternancia("#abrir-checklist", "#secao-checklist", "#titulo-checklist");
  ligarAlternancia("#abrir-golpe", "#secao-golpe", "#titulo-golpe");

  fluxo.querySelector("#form-ajustes")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const erro = fluxo.querySelector<HTMLElement>("#erro-ajustes")!;
    const campo = (id: string) => fluxo.querySelector<HTMLInputElement>(id)!.value;
    const aliquota = campo("#aj-aliquota").trim() === "" ? undefined : lerValor(campo("#aj-aliquota"));
    const das = lerValor(campo("#aj-das"));
    const dasMei = lerValor(campo("#aj-das-mei"));
    if (
      aliquota === null ||
      (aliquota !== undefined && aliquota > 100) ||
      das === null ||
      das > 100 ||
      dasMei === null
    ) {
      erro.textContent = "Confira os ajustes: porcentagens entre 0 e 100, valores só com números.";
      erro.hidden = false;
      return;
    }
    estado.ano = Number(fluxo.querySelector<HTMLSelectElement>("#aj-ano")!.value);
    estado.reducaoPercentual = Number(
      fluxo.querySelector<HTMLSelectElement>("#aj-reducao")!.value,
    ) as ReducaoPercentual;
    estado.aliquotaTotalPercentual = aliquota;
    estado.aliquotaDasPercentual = das;
    estado.dasMeiMensal = dasMei;
    mostrarResultado(true);
  });

  focarPergunta();
}

mostrarPergunta1();
