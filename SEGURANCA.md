# Segurança e privacidade

Auditoria de 2026-12-16, boas práticas AppSec/OWASP para site estático.
Este site é educativo: não tem backend, cadastro, login nem banco de dados.

## O que foi verificado

| Área | Situação |
| --- | --- |
| XSS | A tela usa `innerHTML`, mas só com texto interno do projeto e números formatados; o que a pessoa digita vira número (`lerValor`) e nunca volta como texto. Mesmo assim, todo texto de dados interpolado passa por `esc()` (escape de `& < > " '`), para continuar seguro se um dia entrar texto de fora. Sem `eval`, sem `document.write`, sem script inline. |
| CSP / headers | No Cloudflare Pages os headers vão pelo arquivo `_headers` (copiado para o `_site/` no build) e a CSP também vai por `<meta>` como reforço: `default-src 'self'`, `script-src 'self'`, `style-src 'self'` (sem style inline no HTML gerado), `connect-src 'none'` (o site não faz nenhuma chamada de rede), `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`. `referrer: no-referrer`. `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` e `Permissions-Policy` restritiva vão no `_headers`; o HTTPS/HSTS é da plataforma Cloudflare. |
| Dependências | **Zero dependências de runtime**: o site publicado é HTML/CSS/JS puro. Só devDependencies (`typescript`, `@types/node`), que não vão para o site. `npm audit --omit=dev`: 0 vulnerabilidades. O audit completo foi bloqueado pela política do registry neste ambiente; o CI roda `npm audit --omit=dev --audit-level=high` a cada push. |
| Segredos | Nenhuma chave, senha ou token no repositório. `.env.example` documenta que nenhuma variável é necessária. `dist/` e `node_modules/` fora do git. |
| Links externos | Só dois, oficiais (gov.br/Receita Federal e GitHub da Receita), com `rel="noopener noreferrer"`. Nenhum recurso externo é carregado (sem fonte, imagem, analytics ou CDN de terceiros). |
| Privacidade | Nada do que a pessoa digita é enviado ou guardado: sem `fetch`, sem cookie, sem `localStorage`/`sessionStorage`, sem analytics. A conta roda 100% no navegador — a CSP `connect-src 'none'` trava qualquer tentativa futura de chamada de rede sem revisão. |
| Entrada do usuário | Valores com teto de sanidade (acima de R$ 1 bilhão/mês é tratado como erro de digitação), `maxlength` nos campos e validação de porcentagens entre 0 e 100 nos ajustes. |
| Acessibilidade básica | `lang="pt-BR"`, botões grandes (≥ 3,5rem), foco visível (`:focus-visible`), `aria-live` no resultado, `aria-expanded`/`aria-controls` nas seções que abrem, erro de campo com `role="alert"` e `aria-invalid`, tema claro/escuro, fonte do sistema (sem baixar fonte). Não foi feito teste com leitor de tela real. |
| CI | Workflow de testes com permissões mínimas (`contents: read`); a publicação é pelo Cloudflare Pages ligado ao repositório, sem workflow de deploy. Actions oficiais do GitHub por versão maior (`@v4`/`@v5`), sem pin por SHA — aceitável para este tamanho; revisar se o projeto crescer. |

## Regras para mexer no site sem quebrar isso

1. Não colocar texto digitado pela pessoa (ou vindo de URL) direto no
   `innerHTML` — passar por `esc()` ou usar `textContent`.
2. Não adicionar script, fonte, imagem ou analytics de terceiros sem
   revisar a CSP e este documento. A promessa do site é "nada sai do
   aparelho".
3. Não guardar número de ninguém (nem em `localStorage`) sem decisão
   explícita e aviso na tela.
4. Dependência nova de runtime precisa de justificativa: hoje são zero,
   e é isso que mantém a superfície de ataque mínima.
