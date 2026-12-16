/**
 * Tabelas e premissas da reforma tributária do consumo (IBS/CBS).
 *
 * Regra do projeto: número oficial vem com fonte e data; número futuro é
 * sempre rotulado "estimativa" e pode ser editado por quem usa a calculadora.
 * Nunca tratar alíquota futura como fato — ela ainda será fixada ano a ano
 * por resolução do Senado, com cálculo do TCU (LC 214/2025, arts. 14, 18 e 349).
 *
 * Base: levantamento de 2026-12-16 a partir de fontes oficiais
 * (Receita Federal/gov.br, Senado, LC 214/2025, LC 227/2026).
 */

export type TipoPremissa = "oficial" | "estimativa";

export interface AliquotaAno {
  ano: number;
  /** CBS + IBS somados, em % (ex.: 10.5 = 10,5%). */
  totalPercentual: number;
  cbsPercentual: number;
  ibsPercentual: number;
  tipo: TipoPremissa;
  fonte: string;
  observacao: string;
}

/**
 * Alíquota padrão (sem redução) por ano da transição.
 * 2026 e 2027 estão fixados; 2028 em diante são premissas editáveis.
 */
export const ALIQUOTAS_POR_ANO: AliquotaAno[] = [
  {
    ano: 2026,
    totalPercentual: 1.0,
    cbsPercentual: 0.9,
    ibsPercentual: 0.1,
    tipo: "oficial",
    fonte: "LC 214/2025, art. 348 (ano de teste)",
    observacao:
      "Ano de teste: destaca na nota, mas o recolhimento é dispensado para quem cumpre as obrigações acessórias. Simples não destaca o teste.",
  },
  {
    ano: 2027,
    totalPercentual: 10.5,
    cbsPercentual: 10.4,
    ibsPercentual: 0.1,
    tipo: "oficial",
    fonte:
      "Resolução do Senado nº 61/2026 (referência CBS 10,5%) com desconto de 0,1 p.p. da LC 214/2025, art. 347; IBS 0,05% + 0,05% (art. 344)",
    observacao:
      "CBS cobrada de verdade; PIS e Cofins extintos; ICMS/ISS ainda integrais.",
  },
  {
    ano: 2028,
    totalPercentual: 10.5,
    cbsPercentual: 10.4,
    ibsPercentual: 0.1,
    tipo: "estimativa",
    fonte: "Premissa editável — referência de 2028 ainda não fixada",
    observacao:
      "A lei prevê referência do ano menos 0,1 p.p. + IBS de 0,1%, mas a referência de 2028 só será fixada depois. Valor repetido de 2027 só como ponto de partida.",
  },
  {
    ano: 2029,
    totalPercentual: 15.0,
    cbsPercentual: 10.5,
    ibsPercentual: 4.5,
    tipo: "estimativa",
    fonte: "Premissa ilustrativa editável — IBS de 2029 ainda não fixado",
    observacao: "IBS começa a subir; ICMS/ISS caem para 90% das alíquotas atuais.",
  },
  {
    ano: 2030,
    totalPercentual: 19.0,
    cbsPercentual: 10.5,
    ibsPercentual: 8.5,
    tipo: "estimativa",
    fonte: "Premissa ilustrativa editável — IBS de 2030 ainda não fixado",
    observacao: "ICMS/ISS a 80% das alíquotas atuais.",
  },
  {
    ano: 2031,
    totalPercentual: 22.0,
    cbsPercentual: 10.5,
    ibsPercentual: 11.5,
    tipo: "estimativa",
    fonte: "Premissa ilustrativa editável — IBS de 2031 ainda não fixado",
    observacao: "ICMS/ISS a 70% das alíquotas atuais.",
  },
  {
    ano: 2032,
    totalPercentual: 24.0,
    cbsPercentual: 10.5,
    ibsPercentual: 13.5,
    tipo: "estimativa",
    fonte: "Premissa ilustrativa editável — IBS de 2032 ainda não fixado",
    observacao: "ICMS/ISS a 60% das alíquotas atuais.",
  },
  {
    ano: 2033,
    totalPercentual: 26.5,
    cbsPercentual: 10.5,
    ibsPercentual: 16.0,
    tipo: "estimativa",
    fonte: "Estimativa de mercado editável — alíquota cheia ainda não fixada",
    observacao:
      "Modelo completo: ICMS e ISS extintos. O total cheio (CBS + IBS) ainda depende de resoluções futuras do Senado e de leis de estados/municípios.",
  },
];

export function aliquotaDoAno(ano: number): AliquotaAno {
  const encontrada = ALIQUOTAS_POR_ANO.find((a) => a.ano === ano);
  if (!encontrada) {
    throw new Error(`Ano fora da transição suportada (2026–2033): ${ano}`);
  }
  return encontrada;
}

/** Reduções da alíquota previstas na LC 214/2025 (por enquadramento em anexo/NCM/NBS). */
export const REDUCOES = [
  {
    percentual: 0,
    rotulo: "Sem redução (alíquota cheia)",
    fundamento: "Regra geral",
  },
  {
    percentual: 30,
    rotulo: "Redução de 30% (profissões regulamentadas)",
    fundamento: "LC 214/2025, art. 127 — 18 profissões intelectuais com conselho, com requisitos societários",
  },
  {
    percentual: 60,
    rotulo: "Redução de 60% (educação, saúde, medicamentos etc.)",
    fundamento: "LC 214/2025, art. 128 — itens dos anexos (NCM/NBS)",
  },
  {
    percentual: 100,
    rotulo: "Alíquota zero (cesta básica nacional etc.)",
    fundamento: "LC 214/2025, art. 125 e Anexo I",
  },
] as const;

export type ReducaoPercentual = (typeof REDUCOES)[number]["percentual"];

/** Teto anual do nanoempreendedor (pessoa física dispensada de IBS/CBS). */
export const TETO_NANOEMPREENDEDOR_ANUAL = 40500;

/**
 * Limite anual de faturamento do MEI vigente em dez/2026. É regra própria
 * do MEI, fora da reforma do consumo, e muda por lei — conferir o valor
 * atual antes de decidir. Usado só para orientar (aviso de cota).
 */
export const LIMITE_MEI_ANUAL = 81000;

/**
 * Parcela de IBS/CBS dentro do DAS do Simples puro, como % da guia,
 * em 2027–2028 (comércio). Fonte secundária — conferir a tabela oficial
 * do anexo/faixa antes de decidir. É também a base do crédito que o
 * cliente aproveita ao comprar de empresa do Simples puro.
 */
export const PARTILHA_IBS_CBS_NO_DAS_2027 = {
  percentualDaGuia: 15.5,
  tipo: "estimativa" as TipoPremissa,
  fonte:
    "Estimativa a partir de fonte secundária (dez/2026); conferir tabela oficial de partilha do anexo/faixa",
};

/**
 * DAS-MEI mensal estimado para 2027 (já incluindo IBS/CBS).
 * Estimativa de imprensa conforme atividade/salário mínimo — conferir
 * a tabela oficial. Editável na calculadora.
 */
export const DAS_MEI_PADRAO_2027 = {
  valorMensal: 90,
  tipo: "estimativa" as TipoPremissa,
  fonte: "Estimativa de imprensa para 2027 (~R$ 88 a R$ 93); conferir tabela oficial do DAS-MEI",
};

/** Janela de opção pelo Simples híbrido mais próxima (efeito no 2º semestre de 2027). */
export const PROXIMA_JANELA_SIMPLES_HIBRIDO = {
  inicio: "2027-03-01",
  fim: "2027-03-31",
  efeito: "julho a dezembro de 2027",
  fonte: "Resoluções CGSN de 2026; opção semestral e irretratável no semestre",
};
