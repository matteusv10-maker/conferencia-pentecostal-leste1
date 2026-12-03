# Conferência Pentecostal · UMADESP Leste 1

Site: https://umadespleste1.com.br

Landing page de 1 dobra para confirmação de presença na Conferência Pentecostal da UMADESP Leste 1 (31/10).

- `index.html`, `styles.css`, `script.js` — site estático (GitHub Pages)
- `assets/` — logos, foto e texturas extraídas da ID visual
- `apps-script/Code.gs` — Web App do Google Apps Script que grava as respostas na planilha **CONFIRMAÇÃO LESTE 1**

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
   - No **Pix**, aparecem a chave e o botão "Enviar comprovante no WhatsApp".
   - Nas outras formas, aparece o botão "Enviar pedido no WhatsApp".
   - Nos dois casos, a mensagem vai pronta para o número configurado, com o nº do pedido, cor, tamanho, quantidade, forma de pagamento e total.

O que editar no `window.CAMISA`:

| Campo | O que é |
|---|---|
| `cores` | As 3 cores (nome, cor da bolinha e `fotos`). A 1ª foto é a de frente; as outras viram miniaturas (ex.: costas). Ex.: `fotos: ["img/cores/oliva-frente.webp", "img/cores/oliva-costas.webp"]`. Use 4:5, 1080 × 1350 |
| `tamanhos` | PP, P, M, G, GG, EG, XG, EXG, ESP |
| `pagamentos` | As 3 formas de pagamento. `preco` é o valor de **cada** camisa naquela forma (`null` = "a definir") |
| `pix` | Chave Pix (hoje `isabellavictoriawe@gmail.com`, tipo e-mail) |
| `whatsapp` | Número que recebe comprovantes e pedidos, com DDI (`5518997607530`) |
| `prazo` | Último dia de pedidos (`AAAA-MM-DD`). Depois dele, a página mostra "Pedidos encerrados" |
| `endpoint` | Opcional: Web App do Apps Script para gravar cada pedido numa planilha. Vazio = só WhatsApp |

Para testar no computador: `python -m http.server 5180 -d .` na pasta do repositório e abra http://localhost:5180/camisas/.
