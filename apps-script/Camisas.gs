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
 * A página envia o pedido quando a pessoa toca no botão do WhatsApp (Pix, débito/QR, dinheiro ou crédito).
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
    const linha = acharLinha_(sheet, p.id, p.whatsapp);
    if (linha) {
      // a pessoa tocou de novo no botão (ou trocou a forma de pagamento): atualiza a mesma linha.
      // Situação e Observações ficam como a equipe deixou.
      sheet.getRange(linha, 5, 1, dados.length).setValues([dados]);
    } else {
      sheet.appendRow([new Date(), p.id, p.nome, ""].concat(dados, [SITUACAO_INICIAL, ""]));
      sheet.getRange(sheet.getLastRow(), 4).setRichTextValue(linkWhats_(p.whatsapp));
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
  const pagamento = forma_(o.pagamento);
  if (!/^UMD-[A-Z0-9]{4,8}$/.test(id) || !nome || whatsapp.length < 10 || !cor || !tamanho ||
      !(quantidade >= 1 && quantidade <= MAX_CAMISAS) || !pagamento) return null;

  const unit = Number(o.valorUnitario);
  const valorUnitario = unit > 0 && unit < 1000 ? unit : "";
  return {
    id: id, nome: nome, whatsapp: whatsapp, cor: cor, tamanho: tamanho, quantidade: quantidade,
    pagamento: pagamento, valorUnitario: valorUnitario,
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

// Procura o mesmo pedido (nº + WhatsApp), de baixo para cima
function acharLinha_(sheet, id, whatsapp) {
  const n = sheet.getLastRow() - 1;
  if (n < 1) return 0;
  const ids = sheet.getRange(2, 2, n, 1).getValues();
  const fones = sheet.getRange(2, 4, n, 1).getValues();
  for (let i = n - 1; i >= 0; i--) {
    if (String(ids[i][0]) === id && String(fones[i][0]).replace(/\D/g, "") === whatsapp) return i + 2;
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
