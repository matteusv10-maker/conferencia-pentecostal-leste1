/**
 * Recebe os pedidos da página da camisa (umadespleste1.com.br/camisas) e grava na
 * planilha "CAMISAS UMADESP - LESTE 1", aba "Pedidos".
 *
 * Instalação: na planilha, Extensões > Apps Script, cole este código e
 * Implantar > Nova implantação > App da Web
 *   - Executar como: Eu
 *   - Quem pode acessar: Qualquer pessoa
 * Copie a URL /exec gerada para "endpoint" no bloco window.CAMISA de camisas/index.html.
 *
 * O visual (cores, filtros, aba Resumo) já está na planilha: este script só grava as linhas.
 * A página envia o pedido em 3 momentos, sempre na mesma linha (pelo nº do pedido):
 *   1. ao tocar em "Ver preço e pagamento" (Pagamento = "A escolher", Situação = "Não finalizou");
 *   2. ao escolher a forma de pagamento (atualiza Pagamento, Valor unit. e Total);
 *   3. ao tocar no botão do WhatsApp (Situação passa de "Não finalizou" para "A conferir").
 */

/**
 * @OnlyCurrentDoc
 * A autorização vale só para esta planilha: o script não enxerga os outros arquivos do Drive.
 */

const PEDIDOS_ID = 0; // aba "Pedidos" (gid=0), mesmo se for renomeada ou movida
const CORES = ["Verde oliva", "Off-white", "Verde musgo"];
const TAMANHOS = ["PP", "P", "M", "G", "GG", "EG", "XG", "EXG", "ESP"];
const MAX_CAMISAS = 20;
const SITUACAO_INICIAL = "A conferir";
const SITUACAO_SEM_WHATS = "Não finalizou"; // abriu o pagamento mas ainda não tocou no WhatsApp
const SEM_PAGAMENTO = "A escolher";
const MESMA_VISITA_MS = 6 * 60 * 60 * 1000; // até 6 h depois, um WhatsApp corrigido ainda é o mesmo pedido

// Colunas da aba Pedidos (A:L):
// Recebido em · Pedido · Nome · WhatsApp · Cor · Tamanho · Qtd. · Pagamento · Valor unit. · Total · Situação · Observações

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    const p = lerPedido_(e);
    if (!p) return json_({ ok: false, error: "Pedido inválido" });

    const sheet = aba_();
    const dados = [p.cor, p.tamanho, p.quantidade, p.pagamento, p.valorUnitario, p.valorTotal];
    let linha = acharLinha_(sheet, p.id, p.whatsapp);
    if (linha) {
      // mesmo pedido (editou, trocou a forma de pagamento ou tocou no WhatsApp): atualiza a mesma linha.
      // Observações e a Situação que a equipe definiu ficam como estão.
      if (p.pagamento === SEM_PAGAMENTO) {
        // envio sem forma de pagamento que chegou depois da escolha: mantém a forma e o valor já gravados
        const atual = sheet.getRange(linha, 8, 1, 2).getValues()[0];
        if (forma_(atual[0])) dados.splice(3, 3, atual[0], atual[1], atual[1] === "" ? "" : atual[1] * p.quantidade);
      }
      sheet.getRange(linha, 3).setValue(p.nome);
      sheet.getRange(linha, 4).setRichTextValue(linkWhats_(p.whatsapp));
      sheet.getRange(linha, 5, 1, dados.length).setValues([dados]);
      if (p.whatsappTocado && String(sheet.getRange(linha, 11).getValue()) === SITUACAO_SEM_WHATS) {
        sheet.getRange(linha, 11).setValue(SITUACAO_INICIAL);
      }
    } else {
      sheet.appendRow([new Date(), p.id, p.nome, ""].concat(dados, [SITUACAO_INICIAL, ""]));
      linha = sheet.getLastRow();
      sheet.getRange(linha, 4).setRichTextValue(linkWhats_(p.whatsapp));
      if (!p.whatsappTocado) {
        // se a coluna Situação tiver lista suspensa sem "Não finalizou", a linha fica como "A conferir"
        try { sheet.getRange(linha, 11).setValue(SITUACAO_SEM_WHATS); } catch (_) {}
      }
    }
    return json_({ ok: true, id: p.id });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json_({ ok: true, service: "Pedidos da camisa · UMADESP Leste 1" });
}

// O corpo chega como JSON em texto puro (navigator.sendBeacon). Tudo é conferido antes de gravar.
function lerPedido_(e) {
  let o = {};
  try {
    o = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (_) {
    o = (e && e.parameter) || {};
  }
  const id = String(o.id || "").trim().toUpperCase();
  const nome = texto_(o.nome, 80);
  const whatsapp = String(o.whatsapp || "").replace(/\D/g, "").slice(-11);
  const cor = CORES.indexOf(String(o.cor || "").trim()) >= 0 ? String(o.cor).trim() : "";
  const tamanho = TAMANHOS.indexOf(String(o.tamanho || "").trim().toUpperCase()) >= 0 ? String(o.tamanho).trim().toUpperCase() : "";
  const quantidade = Math.round(Number(o.quantidade));
  const pagamento = forma_(o.pagamento) || SEM_PAGAMENTO;
  // páginas antigas (sem "etapa") só enviavam ao tocar no WhatsApp
  const whatsappTocado = !o.etapa || o.etapa === "whatsapp";
  if (!/^UMD-[A-Z0-9]{4,8}$/.test(id) || !nome || whatsapp.length < 10 || !cor || !tamanho ||
      !(quantidade >= 1 && quantidade <= MAX_CAMISAS)) return null;

  const unit = Number(o.valorUnitario);
  const valorUnitario = pagamento !== SEM_PAGAMENTO && unit > 0 && unit < 1000 ? unit : "";
  return {
    id: id, nome: nome, whatsapp: whatsapp, cor: cor, tamanho: tamanho, quantidade: quantidade,
    pagamento: pagamento, valorUnitario: valorUnitario, whatsappTocado: whatsappTocado,
    valorTotal: valorUnitario === "" ? "" : valorUnitario * quantidade,
  };
}

// Nomes fixos para a aba Resumo somar certo
function forma_(s) {
  s = String(s || "");
  if (/^\s*pix/i.test(s)) return "Pix";
  if (/d[ée]bito|qr/i.test(s)) return "Débito ou QR Code";
  if (/dinheiro/i.test(s)) return "Dinheiro";
  if (/cr[ée]dito/i.test(s)) return "Crédito";
  return "";
}

function aba_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheets().find((s) => s.getSheetId() === PEDIDOS_ID) || ss.getSheets()[0];
}

// Procura o mesmo pedido pelo nº, de baixo para cima. Com WhatsApp diferente, só conta se a linha for
// recente (a pessoa corrigiu o número na mesma visita): o nº vem do relógio e pode se repetir depois
// de ~17 h, e o pedido antigo de outra pessoa com o mesmo nº não pode ser sobrescrito.
function acharLinha_(sheet, id, whatsapp) {
  const n = sheet.getLastRow() - 1;
  if (n < 1) return 0;
  const linhas = sheet.getRange(2, 1, n, 4).getValues(); // Recebido em · Pedido · Nome · WhatsApp
  for (let i = n - 1; i >= 0; i--) {
    if (String(linhas[i][1]) !== id) continue;
    const recebido = linhas[i][0];
    const fone = String(linhas[i][3]).replace(/\D/g, "").slice(-11);
    if (fone === whatsapp || (recebido instanceof Date && Date.now() - recebido.getTime() < MESMA_VISITA_MS)) return i + 2;
  }
  return 0;
}

// WhatsApp formatado e clicável (abre a conversa com a pessoa)
function linkWhats_(d) {
  const fmt = d.length === 11
    ? "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7)
    : "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
  return SpreadsheetApp.newRichTextValue().setText(fmt).setLinkUrl("https://wa.me/55" + d).build();
}

// Texto puro, sem fórmulas (evita injeção tipo =IMPORTXML(...))
function texto_(v, max) {
  const s = String(v || "").replace(/\s+/g, " ").trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
