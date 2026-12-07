# Conferência Pentecostal · UMADESP Leste 1

Site: https://umadespleste1.com.br

Landing page de 1 dobra para confirmação de presença na Conferência Pentecostal da UMADESP Leste 1 (31/10).

- `index.html`, `styles.css`, `script.js` — site estático (GitHub Pages)
- `assets/` — logos, foto e texturas extraídas da ID visual
- `apps-script/Code.gs` — Web App do Google Apps Script que grava as respostas na planilha **CONFIRMAÇÃO LESTE 1**
- `apps-script/Camisas.gs`: Web App que grava os pedidos da camisa na planilha **CAMISAS UMADESP - LESTE 1** (ver "Planilha de pedidos")

## Integração com a planilha

1. Na planilha: **Extensões → Apps Script**, cole o conteúdo de `apps-script/Code.gs` e salve.
2. **Implantar → Nova implantação → App da Web** — Executar como: *Eu* · Quem pode acessar: *Qualquer pessoa*.
3. Copie a URL que termina em `/exec` para `SCRIPT_URL` em `script.js` e faça commit.

Campos gravados: Data/Hora · Nome completo · WhatsApp · É de alguma igreja? · Nome da igreja.

## Camisa oficial UMADESP 2027 (`/camisas/`)

Página de pedidos da camisa: https://umadespleste1.com.br/camisas/

- `camisas/index.html`: a página e a **configuração** (bloco `window.CAMISA` no topo).
- `camisas/camisas.css` e `camisas/camisas.js`: visual (ID UMADESP 2027) e funcionamento.
- `camisas/img/`: canto barroco e textura de linho (gerados no Gemini). As fotos das cores vão em `camisas/img/cores/`.

Fluxo:
1. **Monte seu pedido**: cor, tamanho, quantidade, nome completo e WhatsApp.
2. **Escolha como pagar**: o preço muda conforme a forma de pagamento.
   - No **Pix**, aparecem a chave e o botão "Enviar comprovante no WhatsApp". Logo abaixo, quem vai pagar no débito ou no QR Code tem um link para falar com a Isabella.
   - Em **dinheiro** e **crédito**, aparece o botão "Falar com a Isabella", e a compra é finalizada pelo WhatsApp.
   - A mensagem vai pronta para o número configurado, com o nº do pedido, cor, tamanho, quantidade, forma de pagamento e total.
3. **Registro**: o pedido é gravado na planilha ao tocar em "Ver preço e pagamento", atualizado ao escolher a forma de pagamento e de novo ao tocar no botão do WhatsApp (sempre na mesma linha, pelo nº do pedido).

O que editar no `window.CAMISA`:

| Campo | O que é |
|---|---|
| `cores` | As 3 cores (nome, cor da bolinha e `fotos`). A 1ª foto é a de frente; as outras viram miniaturas (ex.: costas). Ex.: `fotos: ["img/cores/oliva-frente.webp", "img/cores/oliva-costas.webp"]`. Use 4:5, 1080 × 1350 |
| `tamanhos` | PP, P, M, G, GG, EG, XG, EXG, ESP |
| `pagamentos` | As 3 formas de pagamento. `preco` é o valor de **cada** camisa naquela forma (`null` = "a definir") |
| `pix` | Chave Pix (hoje `isabellavictoriawe@gmail.com`, tipo e-mail) |
| `whatsapp` | Número que recebe comprovantes e pedidos, com DDI (`5518997607530`) |
| `prazo` | Último dia de pedidos (`AAAA-MM-DD`). Depois dele, a página mostra "Pedidos encerrados" |
| `endpoint` | URL `/exec` do Web App que grava cada pedido na planilha (ver abaixo). Vazio = só WhatsApp |

Para testar no computador: `python -m http.server 5180 -d .` na pasta do repositório e abra http://localhost:5180/camisas/. Com o `endpoint` preenchido, o teste também grava na planilha: apague a linha de teste depois.

### Planilha de pedidos

Os pedidos caem na planilha **CAMISAS UMADESP - LESTE 1**, no Google Drive da conta **matteusv10**. O link fica fora deste README porque a planilha guarda nome e WhatsApp de quem compra.

- **Pedidos**: uma linha por pedido, com Recebido em, Pedido, Nome, WhatsApp (clicável), Cor, Tamanho, Qtd., Pagamento, Valor unit., Total, Situação e Observações. Quem tocou no WhatsApp fica como "A conferir". A equipe muda a Situação para Pago, Entregue ou Cancelado.
- **Resumo**: totais, camisas por cor e tamanho (o que pedir para a confecção), por forma de pagamento e por situação. Os cancelados e os "Não finalizou" ficam fora das contas.
- O pedido entra quando a pessoa toca em "Ver preço e pagamento", com Pagamento "A escolher" e Situação **"Não finalizou"**. Ao escolher a forma de pagamento, a mesma linha é atualizada. Ao tocar no botão do WhatsApp, a Situação passa para "A conferir". "Não finalizou" = a pessoa viu o preço mas não mandou mensagem.
- Edições, trocas de forma de pagamento e novos toques no botão atualizam a mesma linha. Observações e a Situação que a equipe definiu ficam como estão.

O código de `apps-script/Camisas.gs` fica no Apps Script da própria planilha: projeto "Pedidos da camisa UMADESP", implantação "Pedidos da camisa 2027", executada como matteusv10 e aberta a *Qualquer pessoa*. O script só enxerga essa planilha (`@OnlyCurrentDoc`).

Para mudar o código sem trocar a URL: cole o código novo, salve e vá em **Implantar → Gerenciar implantações → editar (lápis) → Versão: Nova versão → Implantar**. Uma *Nova implantação* gera outra URL, e aí é preciso trocar o `endpoint` no `window.CAMISA`.
