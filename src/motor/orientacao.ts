/**
 * Plano de orientação depois do resultado: o site não só simula, ele diz
 * o que acontece com a pessoa e qual é o próximo passo, em linguagem
 * simples. Função pura (sem tela) para poder testar as faixas.
 *
 * Faixas usadas:
 * - até R$ 40.500/ano sem empresa: nanoempreendedor, dispensado de IBS/CBS;
 * - até R$ 81.000/ano: cabe no MEI (teto atual do MEI — conferir a regra
 *   vigente, porque teto de MEI muda por lei própria, fora da reforma);
 * - acima disso: caminho é empresa no Simples com contador.
 */

import { LIMITE_MEI_ANUAL, TETO_NANOEMPREENDEDOR_ANUAL } from "./tabelas.js";

export type EscolhaOrientacao =
  | "nanoempreendedor"
  | "mei"
  | "simples-puro"
  | "regime-regular"
  | "nao-sei";

export interface PlanoOrientacao {
  titulo: string;
  linhas: string[];
}

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

export function planoOrientacao(
  escolha: EscolhaOrientacao,
  vendasMensais: number,
): PlanoOrientacao {
  const anual = vendasMensais * 12;
  const vendasFmt = moeda.format(vendasMensais);
  const anualFmt = moeda.format(anual);

  if (escolha === "nanoempreendedor") {
    if (anual <= TETO_NANOEMPREENDEDOR_ANUAL) {
      return {
        titulo: "Seu plano: você está dentro do limite",
        linhas: [
          `Você vende cerca de ${vendasFmt} por mês (${anualFmt} por ano), dentro do limite de ${moeda.format(TETO_NANOEMPREENDEDOR_ANUAL)} por ano de quem vende sem empresa.`,
          "Nesse caso você não paga o imposto novo (IBS/CBS) e não precisa abrir CNPJ por causa dele.",
          "Guarde um controle simples do que vende todo mês. Se um dia passar do limite, volte aqui: o próximo passo costuma ser virar MEI.",
        ],
      };
    }
    if (anual <= LIMITE_MEI_ANUAL) {
      return {
        titulo: "Seu plano: passou do limite sem empresa — veja o MEI",
        linhas: [
          `Você vende cerca de ${vendasFmt} por mês (${anualFmt} por ano). Isso passa do limite de ${moeda.format(TETO_NANOEMPREENDEDOR_ANUAL)} por ano de quem vende só no CPF, sem empresa.`,
          `O caminho mais simples costuma ser virar MEI: cabe até ${moeda.format(LIMITE_MEI_ANUAL)} por ano e você paga uma guia fixa por mês, sem conta complicada.`,
          "Abrir MEI é de graça no gov.br. Se travar em alguma tela, o SEBRAE ajuda de graça, e um contador confirma se o MEI serve para o que você vende.",
          "Não deixe para depois: vender acima do limite sem se formalizar pode gerar cobrança com multa e juros quando a Receita cruzar seus dados (Pix, cartão, nota de quem compra de você).",
        ],
      };
    }
    return {
      titulo: "Seu plano: procure um contador — MEI já não cabe",
      linhas: [
        `Você vende cerca de ${vendasFmt} por mês (${anualFmt} por ano). Isso passa do limite de quem vende sem empresa (${moeda.format(TETO_NANOEMPREENDEDOR_ANUAL)}/ano) e também do limite do MEI (${moeda.format(LIMITE_MEI_ANUAL)}/ano).`,
        "O caminho costuma ser abrir uma empresa no Simples Nacional. Isso não se faz sozinho no impulso: um contador monta a empresa do jeito certo para o que você vende e diz quanto fica a guia por mês.",
        "Enquanto isso, guarde controle de tudo que entra e sai, com nota do que você compra. É esse papel que evita cair na malha fina: o problema não é ganhar dinheiro, é ganhar sem declarar e sem saber quanto deve, para quem e como pagar.",
      ],
    };
  }

  if (escolha === "mei") {
    if (anual <= LIMITE_MEI_ANUAL) {
      return {
        titulo: "Seu plano: continue no MEI e pague a guia em dia",
        linhas: [
          `Você vende cerca de ${vendasFmt} por mês (${anualFmt} por ano), dentro do limite do MEI de ${moeda.format(LIMITE_MEI_ANUAL)} por ano.`,
          "Continue pagando o DAS-MEI todo mês e guardando um controle simples das vendas. A reforma não muda essa lógica para você.",
          "Se suas vendas chegarem perto do limite, fale com um contador antes de estourar — sair do MEI do jeito certo sai mais barato que ser desenquadrado depois.",
        ],
      };
    }
    return {
      titulo: "Atenção: suas vendas passam do limite do MEI",
      linhas: [
        `Você vende cerca de ${vendasFmt} por mês (${anualFmt} por ano), acima do limite do MEI de ${moeda.format(LIMITE_MEI_ANUAL)} por ano.`,
        "Passar do limite pode desenquadrar você do MEI e gerar cobrança retroativa. Procure um contador logo para migrar para ME no Simples do jeito certo, em vez de esperar a Receita descobrir.",
        "Guarde notas e controle de vendas: é com esse papel que o contador calcula o que você deve, para quem e como pagar.",
      ],
    };
  }

  if (escolha === "simples-puro") {
    return {
      titulo: "Seu plano: confira a guia nova e simule o híbrido com o contador",
      linhas: [
        "Peça ao seu contador a nova porcentagem da sua guia (DAS) a partir de 2027 e confira se o cadastro dos seus produtos/serviços está certo — cadastro errado gera imposto errado.",
        "Se você vende para outras empresas, compare a guia normal com pagar o imposto novo por fora (Simples híbrido): a próxima janela de escolha é de 1º a 31 de março de 2027. Decida com o contador, não só por esta conta de exemplo.",
        "Guarde nota de tudo que compra: no híbrido, compra com nota vira desconto; sem nota, não desconta nada.",
      ],
    };
  }

  if (escolha === "regime-regular") {
    return {
      titulo: "Seu plano: refaça preço e crédito com o contador",
      linhas: [
        "No imposto novo, o que você compra com nota vira desconto. Revise fornecedores: comprar de quem não gera crédito (MEI) ou gera pouco (Simples na guia normal) muda sua conta.",
        "Refaça a formação de preço para 2027 com seu contador e revise contratos longos — sem cláusula de ajuste, a diferença da reforma pode sair do seu bolso.",
      ],
    };
  }

  return {
    titulo: "Seu plano: descubra como você paga imposto hoje",
    linhas: [
      "Olhe a guia que você paga todo mês: se está escrito DAS-MEI, você é MEI; se é DAS do Simples Nacional, sua empresa é do Simples; se não paga guia nenhuma e vende no CPF, você está por conta própria.",
      `Se vende mais de ${moeda.format(TETO_NANOEMPREENDEDOR_ANUAL)} por ano sem empresa, ou mais de ${moeda.format(LIMITE_MEI_ANUAL)} por ano como MEI, procure um contador ou o SEBRAE (ajuda de graça) para se ajustar antes de virar cobrança.`,
      "Depois refaça a conta aqui escolhendo a opção certa.",
    ],
  };
}

/** Exemplos para a pessoa se localizar, em linguagem simples. */
export const EXEMPLOS_ORIENTACAO: { titulo: string; detalhe: string }[] = [
  {
    titulo: "Vende R$ 3 mil por mês, sem CNPJ",
    detalhe:
      "São R$ 36 mil por ano, dentro do limite de R$ 40.500: não paga o imposto novo e não precisa abrir empresa por causa dele. Só guardar um controle do que vende.",
  },
  {
    titulo: "Vende R$ 4.500 por mês, sem CNPJ",
    detalhe:
      "São R$ 54 mil por ano: passou do limite de quem vende só no CPF. O caminho simples é virar MEI (cabe até R$ 81 mil por ano), de graça no gov.br, pagando uma guia fixa por mês.",
  },
  {
    titulo: "Vende R$ 7 mil por mês, sem CNPJ",
    detalhe:
      "São R$ 84 mil por ano: passa do limite sem empresa e também do limite do MEI. Aí o caminho é empresa no Simples com contador — ele diz quanto fica a guia e como pagar, para não cair na malha fina.",
  },
];

/** Como pagar menos imposto do jeito certo (e o que não fazer). */
export const PAGAR_MENOS_DO_JEITO_CERTO: { titulo: string; detalhe: string }[] = [
  {
    titulo: "Esteja no regime certo para o seu tamanho",
    detalhe:
      "Quem vende pouco sem empresa não paga o imposto novo; quem cresceu paga menos formalizado (MEI ou Simples) do que devendo multa e juros depois. Regime errado é imposto a mais.",
  },
  {
    titulo: "Compre com nota e guarde as notas",
    detalhe:
      "No imposto novo, compra com nota vira desconto para quem paga por fora da guia ou é empresa maior. Sem nota, sem desconto — e sem prova do seu gasto.",
  },
  {
    titulo: "Separe o dinheiro da venda do dinheiro de casa",
    detalhe:
      "Conta separada para o negócio (mesmo que simples) mostra quanto entra de verdade e evita a bagunça que faz a pessoa dever sem saber quanto.",
  },
  {
    titulo: "Não atrase a guia",
    detalhe:
      "Guia atrasada tem multa e juros todo mês. Pagar em dia é o desconto mais fácil que existe.",
  },
  {
    titulo: "Dinheiro vivo ou CPF de outra pessoa para esconder venda é sonegação",
    detalhe:
      "Esconder renda usando dinheiro vivo, conta de parente ou Pix de outra pessoa não é economia: é sonegação, e quando a Receita cruza os dados a cobrança vem com multa e juros, bem mais cara. O caminho barato de verdade é formalizar no regime certo e declarar.",
  },
];

/** Quem procurar e como se paga, sem juridiquês. */
export const QUEM_PROCURAR_E_COMO_PAGAR: { titulo: string; detalhe: string }[] = [
  {
    titulo: "SEBRAE — ajuda de graça para quem está começando",
    detalhe:
      "Orienta sobre virar MEI, abrir empresa e organizar as contas, sem cobrar. Bom primeiro passo para quem vende por conta própria.",
  },
  {
    titulo: "Contador — para abrir empresa, sair do MEI ou decidir o híbrido",
    detalhe:
      "É quem calcula sua guia de verdade, monta a empresa no regime certo e responde pelo enquadramento. Leve seu controle de vendas e notas de compra.",
  },
  {
    titulo: "gov.br — onde as coisas oficiais acontecem",
    detalhe:
      "Abrir MEI, gerar guia do DAS-MEI e conferir informações é no gov.br e no Portal do Simples Nacional. Cobrança que chega por WhatsApp ou Pix para pessoa física é golpe.",
  },
  {
    titulo: "Como se paga",
    detalhe:
      "MEI e Simples pagam uma guia mensal (DAS) gerada no site oficial. Empresa maior e Simples híbrido pagam o imposto novo apurado nas notas, também por guia oficial. Ninguém paga imposto novo por Pix avulso para pessoa física.",
  },
];
