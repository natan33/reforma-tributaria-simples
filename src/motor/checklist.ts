/**
 * Checklist de adaptação por perfil e alertas anti-golpe, em linguagem simples.
 * Conteúdo educativo a partir da base de conhecimento de 2026-12-16
 * (fontes oficiais: Receita Federal/gov.br, Senado, LC 214/2025).
 */

import type { Perfil } from "./calculo.js";

export interface ItemChecklist {
  titulo: string;
  detalhe: string;
  prazo: string;
}

export const CHECKLISTS: Record<Perfil, ItemChecklist[]> = {
  nanoempreendedor: [
    {
      titulo: "Confira se você está dentro do teto",
      detalhe:
        "Pessoa física que fatura até R$ 40.500 por ano é dispensada de IBS/CBS: sem CNPJ, sem nota própria e sem imposto novo para calcular.",
      prazo: "Agora",
    },
    {
      titulo: "Guarde um controle simples do que vende",
      detalhe:
        "Anote quanto entra por mês (caderno ou planilha). Se passar do teto, você precisa mudar de perfil — e o controle prova quanto faturou.",
      prazo: "Todo mês",
    },
    {
      titulo: "Passou do teto? Veja MEI ou Simples",
      detalhe:
        "Acima de R$ 40.500/ano, o caminho costuma ser virar MEI (valor fixo mensal) ou abrir ME no Simples. Compare na calculadora e fale com um contador.",
      prazo: "Ao passar do teto",
    },
    {
      titulo: "Desconfie de quem cobra para 'regularizar' você",
      detalhe:
        "Nanoempreendedor não precisa pagar ninguém para existir. Veja a seção anti-golpe abaixo.",
      prazo: "Sempre",
    },
  ],
  mei: [
    {
      titulo: "Continue pagando o DAS-MEI todo mês",
      detalhe:
        "A lógica não muda: valor fixo mensal já incluindo IBS/CBS, sem cálculo por nota. Confira o valor oficial de 2027 na tabela do DAS-MEI.",
      prazo: "Todo mês",
    },
    {
      titulo: "Saiba que você não gera crédito para o cliente",
      detalhe:
        "Empresa que compra de MEI não aproveita crédito de IBS/CBS. Se seu cliente é empresa e pede nota com crédito, talvez valha estudar virar ME no Simples.",
      prazo: "Ao negociar com empresas",
    },
    {
      titulo: "Não existe opção de Simples híbrido para MEI",
      detalhe:
        "Quem promete 'colocar seu MEI no regime regular' está errado ou é golpe. Essa opção é só para ME/EPP do Simples.",
      prazo: "Sempre",
    },
    {
      titulo: "Acompanhe seu teto de faturamento",
      detalhe:
        "O teto do MEI é regra própria, fora da reforma do consumo. Se estiver perto de estourar, fale com um contador antes, não depois.",
      prazo: "Todo mês",
    },
  ],
  "simples-puro": [
    {
      titulo: "Entenda o que muda no seu DAS",
      detalhe:
        "A partir de 2027, IBS/CBS entram dentro do DAS no lugar de PIS/Cofins, com novas tabelas de partilha. Peça ao contador sua nova alíquota efetiva por faixa/anexo.",
      prazo: "Antes de jan/2027",
    },
    {
      titulo: "Prepare a nota fiscal para os campos novos",
      detalhe:
        "NFS-e do Simples com campos IBS/CBS em jan/2027; NF-e/NFC-e/CT-e em 01/03/2027. Cada item leva CST + cClassTrib — cadastro de produto/serviço errado gera imposto errado.",
      prazo: "Jan–mar/2027",
    },
    {
      titulo: "Revise o cadastro de produtos e serviços",
      detalhe:
        "NCM/NBS + cClassTrib definem se paga alíquota cheia, redução de 30%/60% ou zero. Confira item a item com o contador.",
      prazo: "Antes de mar/2027",
    },
    {
      titulo: "Simule o Simples híbrido antes da janela",
      detalhe:
        "Se você vende para empresas, seu cliente aproveita pouco crédito comprando de você. Compare DAS puro × híbrido na calculadora; a próxima janela de opção é 1º a 31/03/2027 (efeito no 2º semestre de 2027).",
      prazo: "Até 31/03/2027",
    },
    {
      titulo: "Ajuste preço e caixa",
      detalhe:
        "A apuração passa a ser por competência (na emissão da nota, não no recebimento). Reveja prazos de recebimento e formação de preço.",
      prazo: "Jan/2027",
    },
  ],
  "simples-hibrido": [
    {
      titulo: "Confirme a opção na janela certa",
      detalhe:
        "A opção pelo regime regular de IBS/CBS é semestral e irretratável no semestre, feita no Portal do Simples Nacional. Próxima janela: 1º a 31/03/2027, efeito de julho a dezembro de 2027.",
      prazo: "01–31/03/2027",
    },
    {
      titulo: "Organize as notas de compra (é o seu crédito)",
      detalhe:
        "No híbrido, crédito só existe com nota de entrada e tributo pago na etapa anterior. Sem nota de compra, sem crédito — e a conta fecha pior.",
      prazo: "Desde já",
    },
    {
      titulo: "Prepare emissor/ERP para destacar IBS/CBS",
      detalhe:
        "Você passa a destacar débito cheio na nota, com CST + cClassTrib por item. Cadastro errado = crédito do cliente errado e problema comercial.",
      prazo: "Antes de jul/2027",
    },
    {
      titulo: "Use o crédito cheio como argumento de venda",
      detalhe:
        "Cliente empresa aproveita crédito cheio comprando de você — mostre isso na proposta comercial, com a simulação da calculadora.",
      prazo: "Ao vender B2B",
    },
    {
      titulo: "Planeje o caixa para o split payment",
      detalhe:
        "Em 2027 o split payment é gradual e facultativo no B2B: o imposto pode sair direto no recebimento. Não conte com o valor cheio entrando no caixa.",
      prazo: "2027",
    },
  ],
  "regime-regular": [
    {
      titulo: "Mapeie o impacto da CBS em 2027 no seu preço",
      detalhe:
        "CBS de 10,4% + IBS de 0,1% em 2027, com crédito amplo nas compras. Prestador de serviço do Presumido sai do PIS/Cofins cumulativo sem crédito para alíquota cheia com crédito — refaça a formação de preço.",
      prazo: "Antes de jan/2027",
    },
    {
      titulo: "Revise cadastro e enquadramento item a item",
      detalhe:
        "NCM/NBS + CST + cClassTrib definem alíquota cheia, redução ou zero. Erro de destaque não se corrige com carta de correção.",
      prazo: "Desde já",
    },
    {
      titulo: "Confira crédito das compras com rigor",
      detalhe:
        "Crédito depende do tributo da compra ter sido pago. Compra de Simples puro gera crédito menor; de MEI, nenhum. Isso muda a escolha de fornecedor.",
      prazo: "Todo mês",
    },
    {
      titulo: "Reveja contratos longos",
      detalhe:
        "Contratos de longo prazo precisam de cláusula de repasse/reequilíbrio da mudança tributária, para não absorver a diferença sozinho.",
      prazo: "Antes de renovar",
    },
    {
      titulo: "Prepare caixa e sistemas para o split payment",
      detalhe:
        "Testes desde out/2026; 2027 gradual e facultativo no B2B; obrigatoriedade depende de ato oficial (expectativa 2028). O imposto sai no recebimento — ajuste o fluxo de caixa.",
      prazo: "2027",
    },
    {
      titulo: "Use a calculadora oficial da Receita para conferir",
      detalhe:
        "A Receita publicou a Calculadora de Tributos oficial (código aberto MIT no GitHub). Confira casos reais nela e com seu contador antes de decidir.",
      prazo: "Sempre",
    },
  ],
};

export interface AlertaGolpe {
  titulo: string;
  detalhe: string;
}

export const ALERTAS_ANTI_GOLPE: AlertaGolpe[] = [
  {
    titulo: "A Receita não cobra por WhatsApp, Pix ou link estranho",
    detalhe:
      "Boleto e guia de verdade você gera no site oficial (gov.br) ou no Portal do Simples Nacional. Recebeu cobrança por mensagem com link encurtado ou Pix para pessoa física? É golpe.",
  },
  {
    titulo: "Ninguém precisa 'ativar' seu CNPJ para a reforma",
    detalhe:
      "Não existe taxa para adaptar CNPJ, MEI ou Simples à reforma tributária. Quem liga ou manda mensagem cobrando isso está tentando te enganar.",
  },
  {
    titulo: "MEI não entra no Simples híbrido",
    detalhe:
      "Se alguém oferecer 'colocar seu MEI no regime regular' ou 'gerar crédito para seu cliente' cobrando por isso, desconfie: essa opção não existe para MEI.",
  },
  {
    titulo: "Desconfie de urgência e ameaça",
    detalhe:
      "Golpista cria pressa: 'pague hoje ou seu CNPJ será cancelado'. Órgão público não resolve assim. Pare, respire e confira no site oficial antes de pagar qualquer coisa.",
  },
  {
    titulo: "Confira sempre na fonte oficial",
    detalhe:
      "Informação de verdade está em gov.br/receitafederal e na página 'Reforma de Fato' da Receita, feita justamente para desfazer boato. Vídeo ou mensagem repassada não é fonte.",
  },
  {
    titulo: "Nunca passe senha, código ou biometria por chamada",
    detalhe:
      "Banco e Receita não pedem senha, código de SMS ou reconhecimento facial por videochamada para 'confirmar cadastro'. Se pedirem, desligue.",
  },
];
