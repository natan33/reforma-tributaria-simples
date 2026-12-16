# Reforma tributária sem complicação

Site simples e educativo para ajudar quem vende — do baleiro ao contador —
a entender a reforma tributária do consumo (os impostos novos **IBS** e
**CBS**) sem juridiquês.

## Em palavras simples: o que ele faz?

1. **Calculadora "quanto vou pagar?"** — fluxo simples em passos, uma
   pergunta por tela, com botões grandes: "Quem é você?" (sem CNPJ, MEI,
   Simples ou empresa maior — ou "não sei", que mostra exemplos rotulados),
   "Quanto você vende por mês?" e, só para Simples/empresa maior, "Quanto
   você gasta comprando com nota?" (vira desconto). O resultado vem em
   número grande e frase simples para 2027; comparativo de perfis (inclui o
   Simples híbrido), ano, redução e premissas ficam recolhidos em
   "Comparar com outros tipos" e "Ver detalhes / ajustar", depois do
   resultado.
2. **Checklist de adaptação** — lista do que fazer, em que ordem e até
   quando, para cada perfil (nota fiscal, cadastro de produtos, preço,
   caixa, janela do Simples híbrido).
3. **Não caia em golpe** — alertas em linguagem simples contra as fraudes
   que usam a reforma como isca.

Sem cadastro, sem backend e sem guardar número nenhum: o cálculo acontece
no navegador de quem usa.

## Aviso importante (disclaimer)

Isto é **simulação educativa com premissas declaradas**. Não é consultoria
tributária, não é apuração oficial, não é o simulador oficial da Receita
Federal e não substitui contador. Quem decide regime é a empresa com seu
contador.

Toda premissa é rotulada na tela:

- **oficial** — número fixado em lei/resolução, com fonte citada
  (ex.: CBS de 10,4% + IBS de 0,1% em 2027);
- **estimativa** — número futuro ainda não fixado ou simplificação da
  conta, editável por quem usa (ex.: alíquota cheia de 2033).

Alíquota futura nunca é tratada como fato: as de referência serão fixadas
ano a ano por resolução do Senado, com cálculo do TCU.

## Como rodar

Pré-requisito: Node.js 20+.

```bash
npm install
npm test        # compila o TypeScript e roda os testes do motor
npm run build   # compila e monta _site/ (o que vai ao ar)
npx serve _site # ou qualquer servidor estático sobre a pasta _site
```

## Publicar no Cloudflare Pages

O site é publicado no **Cloudflare Pages** (grátis), ligado a este
repositório: a cada push na branch `main`, o Cloudflare compila e publica
sozinho.

Configuração do projeto no Cloudflare Pages:

- **Framework preset:** None
- **Build command:** `npm run build`
- **Build output directory:** `_site`
- **Root directory:** (vazio)
- **Variável de ambiente (opcional):** `NODE_VERSION` = `22`

O `npm run build` compila o TypeScript e monta a pasta `_site/` só com o
que vai ao ar: `index.html`, `src/estilo.css`, o JavaScript compilado em
`dist/src/` e o arquivo `_headers` (cabeçalhos de segurança que o
Cloudflare aplica). O `dist/` e o `_site/` não ficam no repositório.

Para conectar (uma vez só, com a conta do dono do projeto):
[dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** →
**Create** → aba **Pages** → **Connect to Git** → autorizar o GitHub →
escolher o repositório `reforma-tributaria-simples` → preencher a
configuração acima → **Save and Deploy**.

Não há variáveis de ambiente na v1 (site 100% estático); o `.env.example`
existe só para deixar isso explícito.

## Estrutura

```
index.html                  página única (calculadora + checklist + anti-golpe)
src/
  main.ts                   liga a tela ao motor (DOM)
  estilo.css                visual simples, claro/escuro, responsivo
  motor/
    tabelas.ts              premissas versionadas: oficial × estimativa, com fonte
    calculo.ts              motor puro de cálculo por perfil (sem tela, sem rede)
    checklist.ts            checklist por perfil + alertas anti-golpe
tests/
  calculo.test.ts           testes unitários do motor (node:test)
.github/workflows/tests.yml CI: instala, compila e testa a cada push/PR
```

## Como a conta funciona (resumo)

- **Nanoempreendedor** (até R$ 40.500/ano): dispensado de IBS/CBS → R$ 0,
  com alerta se o faturamento passar do teto.
- **MEI**: valor fixo mensal do DAS-MEI (editável), sem crédito ao cliente.
- **Simples puro**: DAS = % do faturamento (informado por você); o crédito
  do cliente é a parcela de IBS/CBS embutida na guia.
- **Simples híbrido**: DAS sem a parcela de IBS/CBS + (faturamento −
  compras com nota) × alíquota efetiva; crédito cheio ao cliente.
- **Regime regular**: (faturamento − compras com nota) × alíquota efetiva;
  crédito cheio ao cliente. IRPJ/CSLL ficam fora da conta.
- **Reduções** de 30%/60%/zero aplicam sobre a alíquota, conforme
  enquadramento em anexo/NCM/NBS (LC 214/2025).

## Limitações conhecidas da v1

- Crédito das compras calculado na mesma alíquota das vendas
  (simplificação rotulada); na prática depende do enquadramento de cada
  compra e do tributo ter sido pago.
- Alíquota do DAS e partilha de IBS/CBS na guia são premissas editáveis —
  a tabela oficial varia por anexo/faixa e ano da transição.
- Alíquotas de 2028 em diante são estimativas editáveis, não lei.
- Fora do escopo: Imposto Seletivo por produto, regimes específicos
  (combustíveis, financeiro, imóveis etc.), emissão de nota, apuração
  oficial, classificação fiscal automática de produto e relatório PDF.
- Conferir casos reais na
  [Calculadora de Tributos oficial da Receita](https://github.com/ReceitaFederal)
  (código aberto, licença MIT) e com contador antes de decidir.

## Fontes

Base de conhecimento compilada em 2026-12-16 a partir de fontes oficiais:
Receita Federal/gov.br (incl. página "Reforma de Fato"), Senado
(Resolução nº 61/2026), EC 132/2023, LC 214/2025 e LC 227/2026.
Regra e alíquota mudam em ondas — conferir sempre a fonte oficial antes
de publicar qualquer número.
