/**
 * Pedidos da camiseta do Congresso UMADESP 2027, edição 50 anos.
 * Página: umadespleste1.com.br/camisas/v2 (no lugar do umadesp.vercel.app).
 * Planilha: "CAMISETAS UMADESP 27", aba "Pedidos" (uma linha por camiseta) e aba "Resumo" (contas que se atualizam sozinhas).
 *
 * Instalação, pela conta dona da planilha:
 *   1. Na planilha: Extensões > Apps Script. Cole este código no lugar do que estiver lá e salve.
 *   2. Escolha a função "prepararPlanilha" e clique em Executar (uma vez). Ela monta o cabeçalho, as cores,
 *      a lista de situações e a aba Resumo. Pode rodar de novo quando quiser: não mexe nos pedidos.
 *   3. Implantar > Nova implantação > App da Web (Executar como: Eu; Quem pode acessar: Qualquer pessoa).
 *      Copie a URL /exec para "endpoint" no bloco window.CAMISA de camisas/v2/index.html.
 *
 * A página manda o pedido quando a pessoa toca no botão do WhatsApp (e de novo se ela reabrir a mensagem).
 * O mesmo nº de pedido em até 6 h atualiza a mesma linha; Situação e Observações, que a equipe preenche, ficam como estão.
 */

/**
 * @OnlyCurrentDoc
 * A autorização vale só para esta planilha: o script não enxerga os outros arquivos do Drive.
 */

const PEDIDOS_ID = 0; // a primeira aba da planilha (gid=0), mesmo se for renomeada ou movida
const PEDIDOS_NOME = "Pedidos";
const RESUMO_NOME = "Resumo";
const CABECALHO = ["Recebido em", "Pedido", "Nome", "Igreja", "Regional", "Tamanho", "Cor", "Situação", "Observações"];
const CORES = ["Verde Oliva", "Off-white", "Verde Escuro"];
const ADULTO = ["PP", "P", "M", "G", "GG", "EG", "XG", "EXG"];
const INFANTIL = ["Infantil 2", "Infantil 4", "Infantil 6", "Infantil 8", "Infantil 10", "Infantil 12", "Infantil 14"];
const TAMANHOS = ADULTO.concat(INFANTIL);
const SITUACOES = ["A conferir", "Pago", "Entregue", "Cancelado"];
const SITUACAO_INICIAL = "A conferir";
const MESMA_VISITA_MS = 6 * 60 * 60 * 1000; // até 6 h depois, um WhatsApp corrigido ainda é o mesmo pedido
const LINHAS_PEDIDOS = 3000; // linhas já formatadas na aba Pedidos (o congresso é geral: espaço de sobra)

/* ---------- receber o pedido ---------- */

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    return json_(gravar_(corpo_(e)));
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return json_({ ok: true, service: "Pedidos da camiseta · Congresso UMADESP 2027" });
}

// Tudo é conferido antes de gravar: nº no formato da página, cor e tamanho da lista, textos sem fórmula.
function gravar_(o) {
  const id = String(o.id || "").trim().toUpperCase();
  const nome = texto_(o.nome, 80);
  const igreja = texto_(o.igreja, 80);
  const regional = texto_(o.regional, 60);
  const cor = CORES.indexOf(String(o.cor || "").trim()) >= 0 ? String(o.cor).trim() : "";
  const tamanho = TAMANHOS.indexOf(String(o.tamanho || "").trim()) >= 0 ? String(o.tamanho).trim() : "";
  if (!/^UMD-[A-Z0-9]{4,8}$/.test(id) || !nome || !igreja || !regional || !cor || !tamanho) {
    return { ok: false, error: "Pedido inválido" };
  }
  const sheet = aba_();
  const dados = [nome, igreja, regional, tamanho, cor];
  const linha = acharLinha_(sheet, id);
  if (linha) {
    // tocou de novo no WhatsApp (talvez depois de corrigir algo): atualiza a mesma linha
    sheet.getRange(linha, 3, 1, dados.length).setValues([dados]);
  } else {
    sheet.appendRow([new Date(), id].concat(dados, [SITUACAO_INICIAL, ""]));
  }
  return { ok: true, id: id };
}

function aba_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheets().find((s) => s.getSheetId() === PEDIDOS_ID) || ss.getSheetByName(PEDIDOS_NOME);
  if (!sh) sh = ss.insertSheet(PEDIDOS_NOME, 0); // reserva: se a aba sumir, nasce de novo
  if (sh.getLastRow() === 0) {
    sh.appendRow(CABECALHO);
    sh.setFrozenRows(1);
  }
  return sh;
}

// Mesmo nº nas últimas 6 h = mesmo pedido. Nº repetido de outro dia vira linha nova (não sobrescreve o pedido de ninguém).
function acharLinha_(sheet, id) {
  const n = sheet.getLastRow() - 1;
  if (n < 1) return 0;
  const linhas = sheet.getRange(2, 1, n, 2).getValues(); // Recebido em · Pedido
  for (let i = n - 1; i >= 0; i--) {
    if (String(linhas[i][1]) !== id) continue;
    const recebido = linhas[i][0];
    return recebido instanceof Date && Date.now() - recebido.getTime() < MESMA_VISITA_MS ? i + 2 : 0;
  }
  return 0;
}

// Texto puro, sem fórmulas (evita injeção tipo =IMPORTXML(...))
function texto_(v, max) {
  const s = String(v || "").replace(/\s+/g, " ").trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// O corpo do envio como objeto (JSON em texto puro, do navigator.sendBeacon; formulário comum como reserva)
function corpo_(e) {
  try {
    return JSON.parse((e && e.postData && e.postData.contents) || "{}") || {};
  } catch (_) {
    return (e && e.parameter) || {};
  }
}

/* ---------- visual da planilha: o mesmo da planilha da Leste 1 (rodar pelo editor; pode repetir) ---------- */

const MUSGO = "#283617";
const OLIVA = "#5F6C38";
const CREME = "#FDF9DF";
const PAPEL = "#FAF8EE";
const LINHA_PAR = "#F7F4E6";
const BORDA = "#E2DFC7";
const BORDA_LEVE = "#EBE8D5";
const SUAVE = "#797E6A";
const COR_SITUACAO = { "A conferir": ["#F6ECC7", "#6B5A12"], "Pago": ["#DCE6C5", MUSGO], "Entregue": [MUSGO, CREME], "Cancelado": ["#EEE6E1", "#894A3A"] };
const COR_CAMISETA = { "Verde Oliva": ["#5A6B38", CREME], "Off-white": ["#EEE9DD", MUSGO], "Verde Escuro": ["#26342A", CREME] };

function prepararPlanilha() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sep = separador_(ss);
  const pedidos = aba_();
  arrumarPedidos_(pedidos);
  const resumo = ss.getSheetByName(RESUMO_NOME) || ss.insertSheet(RESUMO_NOME);
  montarResumo_(resumo, sep);
  ss.setActiveSheet(resumo);
  ss.moveActiveSheet(2);
  ss.setActiveSheet(pedidos);
  ss.moveActiveSheet(1);
}

// "," ou ";" entre os argumentos das fórmulas: testa numa aba temporária, que é apagada em seguida
function separador_(ss) {
  const t = ss.insertSheet("teste-" + Date.now());
  try {
    t.getRange(1, 1).setFormula("=SUM(1,2)");
    SpreadsheetApp.flush();
    return t.getRange(1, 1).getValue() === 3 ? "," : ";";
  } finally {
    ss.deleteSheet(t);
  }
}

// Ajusta a grade da aba: corta colunas vazias que sobram e garante linhas suficientes
function grade_(sh, colunas, linhas) {
  const sobra = sh.getMaxColumns() - colunas;
  if (sobra > 0) {
    const vazias = sh.getRange(1, colunas + 1, sh.getMaxRows(), sobra).getValues().every((l) => l.every((v) => v === ""));
    if (vazias) sh.deleteColumns(colunas + 1, sobra);
  } else if (sobra < 0) {
    sh.insertColumnsAfter(sh.getMaxColumns(), -sobra);
  }
  if (sh.getMaxRows() < linhas) sh.insertRowsAfter(sh.getMaxRows(), linhas - sh.getMaxRows());
}

function arrumarPedidos_(p) {
  const C = CABECALHO.length;
  grade_(p, C, LINHAS_PEDIDOS);
  const n = p.getMaxRows();
  const corpo = (col, qtd) => p.getRange(2, col, n - 1, qtd || 1);
  p.setName(PEDIDOS_NOME);
  p.getRange(1, 1, 1, C).setValues([CABECALHO]);

  // texto, alinhamento e larguras (as listas da esquerda alinham à esquerda; códigos e listas curtas, ao centro)
  p.getRange(1, 1, n, C).setFontFamily("Instrument Sans").setFontSize(10).setFontColor(MUSGO)
    .setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  ["center", "center", "left", "left", "center", "center", "center", "center", "left"]
    .forEach((a, i) => p.getRange(1, i + 1, n, 1).setHorizontalAlignment(a));
  [140, 110, 230, 210, 130, 110, 124, 130, 300].forEach((w, i) => p.setColumnWidth(i + 1, w));
  p.getRange(1, 1, 1, C).setBackground(MUSGO).setFontColor(CREME).setFontWeight("bold");
  p.setRowHeight(1, 42);
  p.setRowHeights(2, n - 1, 30);
  corpo(1).setNumberFormat("dd/mm/yyyy hh:mm");
  corpo(2).setNumberFormat("@").setFontWeight("bold");
  corpo(8).setFontWeight("bold");
  corpo(9).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  // situação: lista suspensa (a equipe muda de "A conferir" para Pago, Entregue ou Cancelado)
  corpo(8).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(SITUACOES, true)
    .setAllowInvalid(false).setHelpText("Escolha: " + SITUACOES.join(", ")).build());

  // faixas alternadas, filtro, cabeçalho fixo, sem as linhas de grade
  p.getBandings().forEach((b) => b.remove());
  p.getRange(1, 1, n, C).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false)
    .setHeaderRowColor(MUSGO).setFirstRowColor("#FFFFFF").setSecondRowColor(LINHA_PAR);
  const filtro = p.getFilter();
  if (filtro) filtro.remove();
  p.getRange(1, 1, n, C).createFilter();
  p.setFrozenRows(1);
  p.setHiddenGridlines(true);
  p.setTabColor(OLIVA);

  // cores: pedido cancelado fica apagado; situação e cor da camiseta ganham a sua cor
  const regras = [SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$H2="Cancelado"')
    .setFontColor("#A3A08C").setStrikethrough(true).setRanges([corpo(1, 7)]).build()];
  Object.keys(COR_SITUACAO).forEach((s) => regras.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(s)
    .setBackground(COR_SITUACAO[s][0]).setFontColor(COR_SITUACAO[s][1]).setRanges([corpo(8)]).build()));
  Object.keys(COR_CAMISETA).forEach((c) => regras.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(c)
    .setBackground(COR_CAMISETA[c][0]).setFontColor(COR_CAMISETA[c][1]).setRanges([corpo(7)]).build()));
  p.setConditionalFormatRules(regras);
}

// Linhas da aba Resumo (1 = primeira linha)
const R = { titulo: 2, sub: 3, kpiRot: 5, kpi: 6, secTam: 8, cabTam: 9, tam1: 10, totTam: 25, secSit: 27, cabSit: 28, sit1: 29, nota: 34, secReg: 36, cabReg: 37, reg1: 38, regFim: 157 };

function montarResumo_(r, sep) {
  const f = (s) => "=" + s.replace(/¦/g, sep);
  const P = (col) => "Pedidos!$" + col + "$2:$" + col; // coluna inteira da aba Pedidos, sem o cabeçalho
  const valido = P("B") + "¦\"<>\"¦" + P("H") + "¦\"<>Cancelado\""; // pedido que existe e não foi cancelado
  const borda = (rg, cima, baixo, esq, dir, cor) => rg.setBorder(cima, esq, baixo, dir, null, null, cor || BORDA, SpreadsheetApp.BorderStyle.SOLID);

  // começa do zero: a aba só tem fórmulas (os pedidos ficam na aba Pedidos)
  r.clear();
  r.clearConditionalFormatRules();
  r.getRange(1, 1, r.getMaxRows(), r.getMaxColumns()).breakApart();
  grade_(r, 8, R.regFim + 3);
  if (r.getMaxRows() > R.regFim + 3) r.deleteRows(R.regFim + 4, r.getMaxRows() - (R.regFim + 3));
  r.setHiddenGridlines(true);
  r.setTabColor(MUSGO);
  r.getRange(1, 1, r.getMaxRows(), 8).setBackground(PAPEL).setFontFamily("Instrument Sans").setFontSize(10)
    .setFontColor(MUSGO).setVerticalAlignment("middle");
  [28, 190, 124, 124, 124, 124, 28, 28].forEach((w, i) => r.setColumnWidth(i + 1, w));
  const alturas = { 1: 18, 2: 60, 3: 30, 4: 14, 5: 26, 6: 54, 7: 22, 8: 40, 9: 32, 25: 32, 26: 22, 27: 40, 28: 32, 33: 18, 34: 66, 35: 22, 36: 40, 37: 32 };
  r.setRowHeights(1, R.regFim, 30);
  Object.keys(alturas).forEach((i) => r.setRowHeight(Number(i), alturas[i]));

  // título
  r.getRange(R.titulo, 2, 1, 5).merge().setBackground(MUSGO).setFontColor(CREME).setFontFamily("Instrument Serif")
    .setFontSize(24).setHorizontalAlignment("center");
  r.getRange(R.titulo, 2).setValue("Camisetas do Congresso UMADESP 2027"); // sem "·": a Instrument Serif da planilha não tem esse sinal e o título cairia em outra fonte
  r.getRange(R.sub, 2, 1, 5).merge().setFontColor(OLIVA).setFontSize(9).setFontStyle("italic").setHorizontalAlignment("center");
  r.getRange(R.sub, 2).setValue("Resumo dos pedidos do site. Atualiza sozinho a cada pedido; os cancelados ficam fora das contas.");

  // números de cima
  const kpiRot = r.getRange(R.kpiRot, 2, 1, 5);
  kpiRot.setValues([["PEDIDOS", "ADULTO", "INFANTIL", "A CONFERIR", "JÁ PAGOS"]]).setBackground("#FFFFFF").setFontColor(OLIVA)
    .setFontSize(8).setFontWeight("bold").setHorizontalAlignment("center").setVerticalAlignment("bottom");
  const kpi = r.getRange(R.kpi, 2, 1, 5);
  kpi.setFormulas([[
    f("COUNTIFS(" + valido + ")"),
    f("SUM(F" + R.tam1 + ":F" + (R.tam1 + ADULTO.length - 1) + ")"),
    f("SUM(F" + (R.tam1 + ADULTO.length) + ":F" + (R.totTam - 1) + ")"),
    f("COUNTIFS(" + P("B") + "¦\"<>\"¦" + P("H") + "¦\"A conferir\")"),
    f("COUNTIFS(" + P("B") + "¦\"<>\"¦" + P("H") + "¦\"Pago\")+COUNTIFS(" + P("B") + "¦\"<>\"¦" + P("H") + "¦\"Entregue\")"),
  ]]).setBackground("#FFFFFF").setFontFamily("Instrument Serif").setFontSize(26).setHorizontalAlignment("center").setNumberFormat("0");
  for (let c = 2; c <= 6; c++) {
    borda(r.getRange(R.kpiRot, c), true, false, true, true);
    borda(r.getRange(R.kpi, c), false, true, true, true);
  }

  // títulos das seções e o que cada uma mostra
  const secao = (linha, titulo, nota) => {
    r.getRange(linha, 2).setValue(titulo).setFontFamily("Instrument Serif").setFontSize(17).setVerticalAlignment("bottom");
    r.getRange(linha, 5, 1, 2).merge().setFontColor(SUAVE).setFontSize(9).setFontStyle("italic")
      .setHorizontalAlignment("right").setVerticalAlignment("bottom");
    r.getRange(linha, 5).setValue(nota);
  };
  const cabecalho = (linha, titulos) => r.getRange(linha, 2, 1, titulos.length).setValues([titulos]).setBackground(MUSGO)
    .setFontColor(CREME).setFontSize(9).setFontWeight("bold").setHorizontalAlignment("center");

  // camisetas por cor e tamanho (a conta para a confecção)
  secao(R.secTam, "Camisetas por cor e tamanho", "Quanto pedir para a confecção");
  cabecalho(R.cabTam, ["Tamanho"].concat(CORES, ["Total"]));
  const linhasTam = TAMANHOS.map((t, i) => {
    const l = R.tam1 + i;
    return [t].concat(CORES.map((_, j) => {
      const col = String.fromCharCode(67 + j); // C, D, E
      return f("COUNTIFS(" + P("F") + "¦$B" + l + "¦" + P("G") + "¦" + col + "$" + R.cabTam + "¦" + P("H") + "¦\"<>Cancelado\")");
    }), [f("SUM(C" + l + ":E" + l + ")")]);
  });
  const tabTam = r.getRange(R.tam1, 2, TAMANHOS.length, 5);
  tabTam.setValues(linhasTam.map((l) => [l[0], "", "", "", ""]));
  r.getRange(R.tam1, 3, TAMANHOS.length, 4).setFormulas(linhasTam.map((l) => l.slice(1)));
  tabTam.setBackground("#FFFFFF").setHorizontalAlignment("center").setNumberFormat("0");
  r.getRange(R.tam1, 2, TAMANHOS.length, 1).setFontWeight("bold");
  r.getRange(R.tam1, 6, TAMANHOS.length, 1).setFontWeight("bold");
  tabTam.setBorder(null, true, true, true, null, true, BORDA_LEVE, SpreadsheetApp.BorderStyle.SOLID);
  borda(tabTam, false, false, true, true);
  // linha entre adulto e infantil
  r.getRange(R.tam1 + ADULTO.length, 2, 1, 5).setBorder(true, null, null, null, null, null, OLIVA, SpreadsheetApp.BorderStyle.SOLID);
  const totTam = r.getRange(R.totTam, 2, 1, 5);
  totTam.setValues([["Total", "", "", "", ""]]);
  r.getRange(R.totTam, 3, 1, 4).setFormulas([["C", "D", "E", "F"].map((c) => f("SUM(" + c + R.tam1 + ":" + c + (R.totTam - 1) + ")"))]);
  totTam.setBackground("#E4EBD2").setFontWeight("bold").setHorizontalAlignment("center").setNumberFormat("0");
  totTam.setBorder(true, true, true, true, null, null, BORDA, SpreadsheetApp.BorderStyle.SOLID);
  totTam.setBorder(true, null, null, null, null, null, OLIVA, SpreadsheetApp.BorderStyle.SOLID);

  // por situação
  secao(R.secSit, "Por situação", "Mude a situação na aba Pedidos");
  cabecalho(R.cabSit, ["Situação", "Pedidos", "Adulto", "Infantil"]);
  const linhasSit = SITUACOES.map((s, i) => {
    const l = R.sit1 + i;
    const base = P("B") + "¦\"<>\"¦" + P("H") + "¦$B" + l;
    return [f("COUNTIFS(" + base + ")"), f("COUNTIFS(" + base + "¦" + P("F") + "¦\"<>Infantil*\")"), f("COUNTIFS(" + base + "¦" + P("F") + "¦\"Infantil*\")")];
  });
  const tabSit = r.getRange(R.sit1, 2, SITUACOES.length, 4);
  tabSit.setValues(SITUACOES.map((s) => [s, "", "", ""]));
  r.getRange(R.sit1, 3, SITUACOES.length, 3).setFormulas(linhasSit);
  tabSit.setBackground("#FFFFFF").setHorizontalAlignment("center").setNumberFormat("0");
  tabSit.setBorder(null, true, true, true, null, true, BORDA_LEVE, SpreadsheetApp.BorderStyle.SOLID);
  borda(tabSit, false, true, true, true);
  SITUACOES.forEach((s, i) => r.getRange(R.sit1 + i, 2).setBackground(COR_SITUACAO[s][0]).setFontColor(COR_SITUACAO[s][1]).setFontWeight("bold"));

  // como funciona
  r.getRange(R.nota, 2, 1, 5).merge().setFontColor(SUAVE).setFontSize(9).setFontStyle("italic")
    .setVerticalAlignment("top").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  r.getRange(R.nota, 2).setValue("O pedido entra na aba Pedidos como \"A conferir\" quando a pessoa toca no botão do WhatsApp no site. " +
    "Ao confirmar o pagamento, mude para Pago; ao entregar a camiseta, para Entregue. Os cancelados ficam fora das contas.");

  // por regional (a lista cresce sozinha, da que tem mais pedidos para a que tem menos;
  // maiúsculas e minúsculas contam juntas: "leste 1" e "Leste 1" viram LESTE 1)
  secao(R.secReg, "Por regional", "Como foi digitado no site, em maiúsculas");
  cabecalho(R.cabReg, ["Regional", "Pedidos"]);
  r.getRange(R.reg1, 2).setFormula(f("IFERROR(QUERY(Pedidos!$E$2:$H¦\"select upper(E), count(E) where E <> '' and H <> 'Cancelado' " +
    "group by upper(E) order by count(E) desc label upper(E) '', count(E) ''\"¦0)¦\"\")"));
  r.getRange(R.reg1, 3, R.regFim - R.reg1 + 1, 1).setHorizontalAlignment("center").setNumberFormat("0");

  // zeros apagados, mais pedidos = verde mais forte, e cada regional listada ganha fundo branco
  const regras = [
    SpreadsheetApp.newConditionalFormatRule().whenNumberEqualTo(0).setFontColor("#C2C0AD")
      .setRanges([r.getRange(R.tam1, 3, TAMANHOS.length + 1, 4), r.getRange(R.sit1, 3, SITUACOES.length, 3), r.getRange(R.kpi, 2, 1, 5)]).build(),
    SpreadsheetApp.newConditionalFormatRule().setGradientMinpointWithValue("#FFFFFF", SpreadsheetApp.InterpolationType.NUMBER, "0")
      .setGradientMaxpoint("#C5D09E").setRanges([r.getRange(R.tam1, 3, TAMANHOS.length, 3)]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied("=$B" + R.reg1 + "<>\"\"").setBackground("#FFFFFF")
      .setRanges([r.getRange(R.reg1, 2, R.regFim - R.reg1 + 1, 2)]).build(),
  ];
  r.setConditionalFormatRules(regras);
}
