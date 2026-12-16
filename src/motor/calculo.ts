/**
 * Motor de cálculo da calculadora "quanto vou pagar".
 *
 * Funções puras, sem tela e sem rede: recebem os números que a pessoa
 * informou e devolvem a estimativa com as premissas usadas, rotuladas
 * como "oficial" ou "estimativa".
 *
 * Isto é simulação educativa. Não é apuração oficial, não é consultoria
 * e não decide regime por ninguém — quem decide é a empresa com seu contador.
 */

import {
  aliquotaDoAno,
  DAS_MEI_PADRAO_2027,
  PARTILHA_IBS_CBS_NO_DAS_2027,
  TETO_NANOEMPREENDEDOR_ANUAL,
  type ReducaoPercentual,
  type TipoPremissa,
} from "./tabelas.js";

export type Perfil =
  | "nanoempreendedor"
  | "mei"
  | "simples-puro"
  | "simples-hibrido"
  | "regime-regular";

export const ROTULOS_PERFIL: Record<Perfil, string> = {
  nanoempreendedor: "Nanoempreendedor (pessoa física, até R$ 40.500/ano)",
  mei: "MEI (valor fixo mensal)",
  "simples-puro": "Simples Nacional puro (IBS/CBS dentro do DAS)",
  "simples-hibrido": "Simples híbrido (IBS/CBS por fora, com crédito)",
  "regime-regular": "Regime regular (Lucro Presumido/Real)",
};

export interface EntradaCalculo {
  perfil: Perfil;
  ano: number;
  /** Faturamento do mês, em R$ (base sem IBS/CBS, imposto "por fora"). */
  faturamentoMensal: number;
  /** Compras do mês com nota que geram crédito, em R$. */
  comprasComNotaMensal: number;
  reducaoPercentual: ReducaoPercentual;
  /** Alíquota total (CBS+IBS) informada pela pessoa; se ausente, usa a tabela do ano. */
  aliquotaTotalPercentual?: number;
  /** Alíquota do DAS do Simples informada pela pessoa (% do faturamento). */
  aliquotaDasPercentual?: number;
  /** Valor fixo do DAS-MEI informado pela pessoa, em R$/mês. */
  dasMeiMensal?: number;
}

export interface PremissaUsada {
  descricao: string;
  tipo: TipoPremissa;
  fonte: string;
}

export interface ResultadoCalculo {
  perfil: Perfil;
  ano: number;
  /** Imposto estimado no mês, em R$ (só a parte da reforma/DAS, ver observações). */
  impostoMensal: number;
  /** impostoMensal como % do faturamento mensal. */
  percentualDoFaturamento: number;
  /**
   * Crédito de IBS/CBS que o cliente (empresa) aproveita ao comprar de você,
   * em R$ sobre o faturamento do mês. É o argumento comercial do B2B.
   */
  creditoTransferidoAoCliente: number;
  aliquotaEfetivaPercentual: number;
  premissas: PremissaUsada[];
  observacoes: string[];
}

function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function validar(entrada: EntradaCalculo): void {
  if (entrada.faturamentoMensal < 0 || entrada.comprasComNotaMensal < 0) {
    throw new Error("Faturamento e compras não podem ser negativos.");
  }
  if (
    entrada.aliquotaTotalPercentual !== undefined &&
    (entrada.aliquotaTotalPercentual < 0 || entrada.aliquotaTotalPercentual > 100)
  ) {
    throw new Error("Alíquota total precisa estar entre 0% e 100%.");
  }
  if (
    entrada.aliquotaDasPercentual !== undefined &&
    (entrada.aliquotaDasPercentual < 0 || entrada.aliquotaDasPercentual > 100)
  ) {
    throw new Error("Alíquota do DAS precisa estar entre 0% e 100%.");
  }
}

/** Alíquota efetiva = alíquota nominal × (1 − redução). Ex.: 60% de redução paga 40%. */
export function aliquotaEfetiva(
  aliquotaTotalPercentual: number,
  reducaoPercentual: ReducaoPercentual,
): number {
  return aliquotaTotalPercentual * (1 - reducaoPercentual / 100);
}

export function calcular(entrada: EntradaCalculo): ResultadoCalculo {
  validar(entrada);
  const tabela = aliquotaDoAno(entrada.ano);
  const aliquotaTotal =
    entrada.aliquotaTotalPercentual ?? tabela.totalPercentual;
  const efetiva = aliquotaEfetiva(aliquotaTotal, entrada.reducaoPercentual);
  const fat = entrada.faturamentoMensal;
  const compras = entrada.comprasComNotaMensal;

  const premissas: PremissaUsada[] = [
    {
      descricao: `Alíquota total IBS+CBS de ${aliquotaTotal.toFixed(2).replace(".", ",")}% em ${entrada.ano}`,
      tipo:
        entrada.aliquotaTotalPercentual !== undefined
          ? "estimativa"
          : tabela.tipo,
      fonte:
        entrada.aliquotaTotalPercentual !== undefined
          ? "Valor informado por você na calculadora"
          : tabela.fonte,
    },
  ];
  if (entrada.reducaoPercentual > 0) {
    premissas.push({
      descricao: `Redução de ${entrada.reducaoPercentual}% da alíquota (efetiva de ${efetiva.toFixed(2).replace(".", ",")}%)`,
      tipo: "oficial",
      fonte: "LC 214/2025 — redução depende de enquadramento em anexo/NCM/NBS; confira seu cadastro",
    });
  }

  const observacoes: string[] = [tabela.observacao];
  let imposto = 0;
  let creditoCliente = 0;

  switch (entrada.perfil) {
    case "nanoempreendedor": {
      const anual = fat * 12;
      if (anual <= TETO_NANOEMPREENDEDOR_ANUAL) {
        imposto = 0;
        observacoes.push(
          `Faturamento anual estimado de R$ ${anual.toFixed(2)} está dentro do teto de R$ ${TETO_NANOEMPREENDEDOR_ANUAL.toFixed(2)}: dispensado de IBS/CBS, sem CNPJ e sem nota própria. Não é formalização — sem benefício previdenciário.`,
        );
      } else {
        imposto = 0;
        observacoes.push(
          `Atenção: faturamento anual estimado de R$ ${anual.toFixed(2)} passa do teto de R$ ${TETO_NANOEMPREENDEDOR_ANUAL.toFixed(2)} do nanoempreendedor. Acima do teto, o caminho costuma ser MEI (fixo mensal) ou ME no Simples — compare os perfis na tabela.`,
        );
      }
      creditoCliente = 0;
      break;
    }

    case "mei": {
      const dasMei = entrada.dasMeiMensal ?? DAS_MEI_PADRAO_2027.valorMensal;
      imposto = dasMei;
      creditoCliente = 0;
      premissas.push({
        descricao: `DAS-MEI fixo de R$ ${dasMei.toFixed(2)}/mês (já com IBS/CBS dentro)`,
        tipo: entrada.dasMeiMensal !== undefined ? "estimativa" : DAS_MEI_PADRAO_2027.tipo,
        fonte:
          entrada.dasMeiMensal !== undefined
            ? "Valor informado por você na calculadora"
            : DAS_MEI_PADRAO_2027.fonte,
      });
      observacoes.push(
        "MEI paga valor fixo, venda R$ 5 mil ou R$ 15 mil no mês (respeitado o teto do MEI). Não gera crédito para quem compra e não tem opção pelo Simples híbrido.",
      );
      break;
    }

    case "simples-puro": {
      const dasPct = entrada.aliquotaDasPercentual ?? 6;
      imposto = (fat * dasPct) / 100;
      // Crédito do cliente = IBS/CBS embutido no DAS do fornecedor.
      creditoCliente =
        (imposto * PARTILHA_IBS_CBS_NO_DAS_2027.percentualDaGuia) / 100;
      premissas.push(
        {
          descricao: `DAS de ${dasPct.toFixed(2).replace(".", ",")}% do faturamento`,
          tipo: "estimativa",
          fonte:
            entrada.aliquotaDasPercentual !== undefined
              ? "Valor informado por você — confira sua faixa/anexo no PGDAS-D"
              : "Exemplo editável — sua alíquota real depende do anexo e da faixa do Simples",
        },
        {
          descricao: `Crédito do cliente = ${PARTILHA_IBS_CBS_NO_DAS_2027.percentualDaGuia}% da guia do DAS`,
          tipo: PARTILHA_IBS_CBS_NO_DAS_2027.tipo,
          fonte: PARTILHA_IBS_CBS_NO_DAS_2027.fonte,
        },
      );
      observacoes.push(
        "No Simples puro o IBS/CBS vai dentro do DAS. Quem compra de você aproveita só o crédito embutido na guia — menos que o crédito cheio. Apuração por competência (na emissão da nota).",
      );
      break;
    }

    case "simples-hibrido": {
      const dasPct = entrada.aliquotaDasPercentual ?? 6;
      const dasTotal = (fat * dasPct) / 100;
      // DAS sem a parcela de IBS/CBS + débito menos crédito por fora.
      const dasSemIbsCbs =
        dasTotal * (1 - PARTILHA_IBS_CBS_NO_DAS_2027.percentualDaGuia / 100);
      const debitoMenosCredito = Math.max(fat - compras, 0) * (efetiva / 100);
      imposto = dasSemIbsCbs + debitoMenosCredito;
      creditoCliente = fat * (efetiva / 100);
      premissas.push(
        {
          descricao: `DAS de ${dasPct.toFixed(2).replace(".", ",")}% sem a parcela de IBS/CBS (${PARTILHA_IBS_CBS_NO_DAS_2027.percentualDaGuia}% da guia)`,
          tipo: "estimativa",
          fonte:
            "Simplificação editável — confira sua faixa/anexo e a tabela oficial de partilha",
        },
        {
          descricao: "Crédito das compras na mesma alíquota efetiva das vendas",
          tipo: "estimativa",
          fonte:
            "Simplificação: na prática, o crédito depende do enquadramento de cada compra e do tributo ter sido pago",
        },
      );
      observacoes.push(
        "No híbrido você continua no Simples para os outros tributos, mas apura IBS/CBS por fora: ganha crédito nas compras e transfere crédito cheio ao cliente. Opção semestral e irretratável no semestre; próxima janela de 1º a 31/03/2027 (efeito no 2º semestre de 2027).",
      );
      break;
    }

    case "regime-regular": {
      imposto = Math.max(fat - compras, 0) * (efetiva / 100);
      creditoCliente = fat * (efetiva / 100);
      premissas.push({
        descricao: "Crédito das compras na mesma alíquota efetiva das vendas",
        tipo: "estimativa",
        fonte:
          "Simplificação: na prática, o crédito depende do enquadramento de cada compra e do tributo ter sido pago",
      });
      observacoes.push(
        "Aqui só entra o IBS/CBS (débito das vendas menos crédito das compras com nota). IRPJ/CSLL e demais tributos do Presumido/Real não estão nesta conta. Sem nota de compra, sem crédito.",
      );
      break;
    }
  }

  return {
    perfil: entrada.perfil,
    ano: entrada.ano,
    impostoMensal: arredondar(imposto),
    percentualDoFaturamento:
      fat > 0 ? arredondar((imposto / fat) * 100) : 0,
    creditoTransferidoAoCliente: arredondar(creditoCliente),
    aliquotaEfetivaPercentual: arredondar(efetiva),
    premissas,
    observacoes,
  };
}

/** Compara os cinco perfis com os mesmos números de entrada. */
export function compararPerfis(
  entrada: Omit<EntradaCalculo, "perfil">,
): ResultadoCalculo[] {
  const perfis: Perfil[] = [
    "nanoempreendedor",
    "mei",
    "simples-puro",
    "simples-hibrido",
    "regime-regular",
  ];
  return perfis.map((perfil) => calcular({ ...entrada, perfil }));
}
