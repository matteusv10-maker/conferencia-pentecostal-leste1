/* Camisa oficial UMADESP 2027 · configuração em window.CAMISA (topo de camisas/index.html) */
(() => {
  "use strict";

  const C = Object.assign({
    cores: [], tamanhos: [], maxCamisas: 20, prazo: "", pagamentos: [], pix: {}, whatsapp: "", endpoint: "", instagram: "",
  }, window.CAMISA || {});

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const temPreco = (p) => typeof p === "number" && isFinite(p) && p > 0;
  const plural = (n) => `${n} ${n === 1 ? "camisa" : "camisas"}`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtFone = (d) => (d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`);
  const foneEquipe = C.whatsapp.replace(/\D/g, "").replace(/^55/, "");
  const luminancia = (hex) => {
    const n = parseInt(String(hex).replace("#", ""), 16);
    const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const corPor = (id) => C.cores.find((c) => c.id === id);
  // versão leve (320 x 400) para os cartões de cor e as miniaturas: "foto.webp" -> "foto-mini.webp"
  const mini = (src) => String(src).replace(/\.(webp|jpe?g|png)$/i, "-mini.$1");

  $$("[data-instagram]").forEach((a) => { if (C.instagram) a.href = C.instagram; });

  const estado = { cor: "", foto: 0, tam: "", qtd: 1, pagamento: "", id: "" };

  const form = $("[data-form]");
  const fases = { escolha: $('[data-fase="escolha"]'), pagamento: $('[data-fase="pagamento"]'), encerrado: $('[data-fase="encerrado"]') };
  const blocoCor = $("[data-bloco-cor]");

  /* ---------- prazo ---------- */
  const hojeBR = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(C.prazo) && hojeBR() > C.prazo) {
    const [, mm, dd] = C.prazo.split("-");
    $("[data-encerrado-texto]").textContent = `Os pedidos da camisa foram aceitos até ${dd}/${mm}. Fique de olho no Instagram da UMADESP para novidades.`;
    fases.escolha.hidden = true;
    fases.encerrado.hidden = false;
    blocoCor.hidden = true;
  }

  /* ---------- vitrine: fotos e cores ---------- */
  const janela = $("[data-janela]");
  const janelaImg = $("[data-janela-img]");
  const vazio = $("[data-janela-vazio]");
  const miniaturas = $("[data-miniaturas]");
  const coresBox = $("[data-cores]");

  coresBox.innerHTML = C.cores.map((c) => {
    const tom = luminancia(c.hex) > 0.55 ? "claro" : "escuro";
    const foto = c.fotos && c.fotos[0]
      ? `<img src="${esc(mini(c.fotos[0]))}" alt="" width="320" height="400" decoding="async">`
      : `<svg class="cor__icone" aria-hidden="true"><use href="#i-camisa"/></svg>`;
    return `<label class="cor" data-tom="${tom}" style="--c:${esc(c.hex)}">
        <input type="radio" name="cor" value="${esc(c.id)}">
        <span class="cor__foto">${foto}</span>
        <span class="cor__nome"><i class="cor__ponto" aria-hidden="true"></i>${esc(c.nome)}</span>
      </label>`;
  }).join("");

  const mostrar = (corId, idx = 0) => {
    const c = corPor(corId) || C.cores[0];
    if (!c) return;
    const fotos = c.fotos || [];
    estado.foto = Math.min(idx, Math.max(fotos.length - 1, 0));
    janela.style.setProperty("--c", c.hex);
    janela.dataset.tom = luminancia(c.hex) > 0.55 ? "claro" : "escuro";
    const legenda = (c.legendas || [])[estado.foto] || "";
    if (fotos[estado.foto]) {
      janelaImg.src = fotos[estado.foto];
      janelaImg.alt = `Camisa UMADESP 2027 na cor ${c.nome}${legenda ? `, ${legenda.toLowerCase()}` : ""}`;
      janelaImg.hidden = false;
      vazio.hidden = true;
    } else {
      janelaImg.hidden = true;
      vazio.hidden = false;
      $("[data-vazio-texto]").textContent = `Foto da camisa ${c.nome}`;
    }
    $("[data-cor-legenda]").textContent = c.nome;
    $("[data-foto-legenda]").textContent = fotos.length > 1 ? legenda : "";
    miniaturas.innerHTML = fotos.length > 1
      ? fotos.map((src, i) => `<button type="button" class="mini${i === estado.foto ? " is-ativa" : ""}" data-foto="${i}" aria-pressed="${i === estado.foto}" aria-label="${esc((c.legendas || [])[i] || `Foto ${i + 1}`)}"><img src="${esc(mini(src))}" alt="" width="64" height="80" loading="lazy"></button>`).join("")
      : "";
  };
  miniaturas.addEventListener("click", (e) => {
    const b = e.target.closest("[data-foto]");
    if (b) mostrar(estado.cor || (C.cores[0] || {}).id, +b.dataset.foto);
  });

  coresBox.addEventListener("change", (e) => {
    if (e.target.name !== "cor") return;
    estado.cor = e.target.value;
    mostrar(estado.cor, 0);
    blocoCor.removeAttribute("aria-invalid");
    $("#erro-cor").hidden = true;
  });
  mostrar((C.cores[0] || {}).id, 0);

  /* ---------- tamanhos e quantidade ---------- */
  $("[data-tamanhos]").innerHTML = C.tamanhos.map((t) => `<label class="tam"><input type="radio" name="tamanho" value="${esc(t)}"><span>${esc(t)}</span></label>`).join("");
  const campoTam = $("[data-tamanhos]").closest(".campo");
  form.addEventListener("change", (e) => {
    if (e.target.name === "tamanho") { estado.tam = e.target.value; campoTam.removeAttribute("aria-invalid"); $("#erro-tam").hidden = true; }
  });

  const qtdValor = $("[data-qtd-valor]");
  const atualizarQtd = (animar) => {
    qtdValor.textContent = estado.qtd;
    $("[data-qtd-texto]").textContent = plural(estado.qtd);
    $('[data-qtd="-1"]').disabled = estado.qtd <= 1;
    $('[data-qtd="1"]').disabled = estado.qtd >= C.maxCamisas;
    if (animar && !reduceMotion) { qtdValor.classList.remove("pulo"); void qtdValor.offsetWidth; qtdValor.classList.add("pulo"); }
  };
  $$("[data-qtd]").forEach((b) => b.addEventListener("click", () => {
    estado.qtd = Math.min(C.maxCamisas, Math.max(1, estado.qtd + +b.dataset.qtd));
    atualizarQtd(true);
  }));
  atualizarQtd(false);

  /* ---------- nome e WhatsApp ---------- */
  const nome = $("#f-nome");
  const whats = $("#f-whats");
  const mascara = (v) => {
    const d = v.replace(/\D/g, "").slice(0, 11);
    if (d.length <= 2) return d.length ? `(${d}` : "";
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  };
  whats.addEventListener("input", () => { whats.value = mascara(whats.value); });
  const marcarErro = (el, idErro, mostrar) => {
    el.setAttribute("aria-invalid", mostrar ? "true" : "false");
    if (mostrar) el.setAttribute("aria-errormessage", idErro); else el.removeAttribute("aria-errormessage");
    $(`#${idErro}`).hidden = !mostrar;
  };
  [[nome, "erro-nome"], [whats, "erro-whats"]].forEach(([el, id]) => el.addEventListener("input", () => {
    if (el.getAttribute("aria-invalid") === "true") marcarErro(el, id, false);
  }));

  const validar = () => {
    const okCor = !!estado.cor;
    const okTam = !!estado.tam;
    const okNome = nome.value.trim().split(/\s+/).filter(Boolean).length >= 2;
    const d = whats.value.replace(/\D/g, "");
    const okWhats = d.length === 10 || d.length === 11;
    marcarErro(blocoCor, "erro-cor", !okCor);
    marcarErro(campoTam, "erro-tam", !okTam);
    marcarErro(nome, "erro-nome", !okNome);
    marcarErro(whats, "erro-whats", !okWhats);
    if (!okCor) { $('input[name="cor"]').focus(); return false; }
    if (!okTam) { $('input[name="tamanho"]').focus(); return false; }
    if (!okNome) { nome.focus(); return false; }
    if (!okWhats) { whats.focus(); return false; }
    return true;
  };

  /* ---------- fase 2: preço e pagamento ---------- */
  const resumoBox = $("[data-resumo]");
  const pagsBox = $("[data-pagamentos]");
  const instrucoes = $("[data-instrucoes]");
  const novoPedido = $("[data-novo]");

  const pedido = (forma) => {
    const c = corPor(estado.cor) || {};
    const p = C.pagamentos.find((x) => x.id === estado.pagamento) || {};
    const d = whats.value.replace(/\D/g, "");
    return {
      id: estado.id,
      nome: nome.value.trim().replace(/\s+/g, " "),
      whatsapp: d,
      cor: c.nome || "",
      tamanho: estado.tam,
      quantidade: estado.qtd,
      pagamento: forma || p.nome || "",
      valorUnitario: temPreco(p.preco) ? p.preco : null,
      valorTotal: temPreco(p.preco) ? p.preco * estado.qtd : null,
    };
  };

  const renderResumo = () => {
    const c = corPor(estado.cor);
    const d = whats.value.replace(/\D/g, "");
    resumoBox.innerHTML = `<dl>
      <div><dt>Cor</dt><dd><span class="resumo__cor"><i style="--c:${esc(c.hex)}"></i>${esc(c.nome)}</span></dd></div>
      <div><dt>Tamanho</dt><dd>${esc(estado.tam)}</dd></div>
      <div><dt>Quantidade</dt><dd>${plural(estado.qtd)}</dd></div>
      <div><dt>Nome</dt><dd>${esc(nome.value.trim())}</dd></div>
      <div><dt>WhatsApp</dt><dd>${fmtFone(d)}</dd></div>
    </dl>`;
  };

  const renderPagamentos = () => {
    pagsBox.className = "pags";
    pagsBox.innerHTML = C.pagamentos.map((p) => {
      const total = temPreco(p.preco) ? brl(p.preco * estado.qtd) : "a definir";
      const unit = temPreco(p.preco) ? (estado.qtd > 1 ? `${brl(p.preco)} cada` : "por camisa") : "valor a definir";
      return `<label class="pag">
          <input type="radio" name="pagamento" value="${esc(p.id)}"${p.id === estado.pagamento ? " checked" : ""}>
          <span class="pag__radio" aria-hidden="true"></span>
          <span class="pag__info"><span class="pag__nome">${esc(p.nome)}</span>${p.detalhe ? `<span class="pag__det">${esc(p.detalhe)}</span>` : ""}</span>
          <span class="pag__preco"><strong>${total}</strong><small>${unit}</small></span>
        </label>`;
    }).join("");
  };

  // forma: como a pessoa vai pagar de fato (ex.: "Débito ou QR Code" dentro da faixa do Pix)
  const mensagem = (p, forma) => {
    const o = pedido(forma);
    const linhas = [
      `*Pedido ${o.id}*`,
      `Nome: ${o.nome}`,
      `WhatsApp: ${fmtFone(o.whatsapp)}`,
      `Cor: ${o.cor}`,
      `Tamanho: ${o.tamanho}`,
      `Quantidade: ${o.quantidade}`,
      `Pagamento: ${o.pagamento}`,
      `Total: ${o.valorTotal != null ? brl(o.valorTotal) : "a confirmar"}`,
    ];
    const abertura = p.id === "pix" && !forma
      ? "Olá! Segue o comprovante do Pix referente à *camisa da UMADESP*."
      : `Olá! Quero fazer o pedido da *camisa da UMADESP* e pagar com *${forma ? forma.charAt(0).toLowerCase() + forma.slice(1) : p.nome.toLowerCase()}*.`;
    return `${abertura}\n\n${linhas.join("\n")}`;
  };
  const linkWhats = (p, forma) => `https://wa.me/${C.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(mensagem(p, forma))}`;

  const renderInstrucoes = () => {
    const p = C.pagamentos.find((x) => x.id === estado.pagamento);
    if (!p) { instrucoes.innerHTML = ""; return; }
    const total = temPreco(p.preco) ? brl(p.preco * estado.qtd) : "a definir";
    const fone = fmtFone(foneEquipe);
    const rotulo = esc(p.rotuloTotal || "Total");
    const comWhats = (t) => esc(t).replace("{whats}", `<strong class="nw">${fone}</strong>`);
    if (p.id === "pix") {
      const outrasFormas = /d[ée]bito|qr/i.test(p.nome)
        ? `<p class="alternativa">Vai pagar no débito ou no QR Code? <a href="${linkWhats(p, "Débito ou QR Code")}" target="_blank" rel="noopener" data-enviar>Envie o pedido no WhatsApp</a> e a equipe combina com você.</p>`
        : "";
      instrucoes.innerHTML = `<div class="pix entrando">
          <p class="pix__total">${rotulo} <strong>${total}</strong></p>
          <p class="pix__rotulo">Chave Pix${C.pix.tipo ? ` (${esc(C.pix.tipo)})` : ""}</p>
          <div class="pix__chave"><span data-chave>${esc(C.pix.chave || "")}</span>
            <button type="button" class="btn btn--mini" data-copiar><svg aria-hidden="true"><use href="#i-copiar"/></svg><span data-copiar-texto>Copiar chave</span></button>
          </div>
          <ol class="passos">
            <li>Abra o app do seu banco, escolha <strong>Pix</strong> e cole a chave acima.</li>
            <li>Pague <strong>${total}</strong>.</li>
            <li>Envie o comprovante no WhatsApp <strong class="nw">${fone}</strong>, dizendo que é referente à camisa da UMADESP.</li>
          </ol>
          <a class="btn btn--claro btn--bloco" href="${linkWhats(p)}" target="_blank" rel="noopener" data-enviar><svg aria-hidden="true"><use href="#i-whats"/></svg> Enviar comprovante no WhatsApp</a>
          <p class="nota">A mensagem já vai pronta com o seu pedido. No WhatsApp, anexe o print do comprovante antes de enviar.</p>
          ${outrasFormas}
          <p class="enviado" data-enviado hidden></p>
        </div>`;
    } else {
      instrucoes.innerHTML = `<div class="outra entrando">
          <p class="outra__total">${rotulo} <strong>${total}</strong></p>
          <p>${p.instrucoes ? comWhats(p.instrucoes) : `Envie seu pedido no WhatsApp <strong class="nw">${fone}</strong>. A equipe responde com os próximos passos para pagar com ${esc(p.nome.toLowerCase())}.`}</p>
          <a class="btn btn--claro btn--bloco" href="${linkWhats(p)}" target="_blank" rel="noopener" data-enviar><svg aria-hidden="true"><use href="#i-whats"/></svg> Enviar pedido no WhatsApp</a>
          <p class="nota">A mensagem já vai pronta com a cor, o tamanho, a quantidade e a forma de pagamento.</p>
          <p class="enviado" data-enviado hidden></p>
        </div>`;
    }
  };

  pagsBox.addEventListener("change", (e) => {
    if (e.target.name !== "pagamento") return;
    estado.pagamento = e.target.value;
    renderInstrucoes();
    // no celular o painel (chave Pix, botão do WhatsApp) costuma nascer fora da tela: traz para perto
    const r = instrucoes.getBoundingClientRect();
    if (r.top > innerHeight * 0.7) window.scrollBy({ top: r.top - innerHeight * 0.25, behavior: reduceMotion ? "auto" : "smooth" });
  });

  const copiar = async (texto) => {
    try { await navigator.clipboard.writeText(texto); return true; } catch (_) {
      const t = document.createElement("textarea");
      t.value = texto; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.append(t); t.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (__) { ok = false; }
      t.remove();
      return ok;
    }
  };

  instrucoes.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-copiar]");
    if (b) {
      const ok = await copiar(C.pix.chave || "");
      const label = $("[data-copiar-texto]", b);
      label.textContent = ok ? "Chave copiada" : "Copie a chave acima";
      setTimeout(() => { label.textContent = "Copiar chave"; }, 2500);
      return;
    }
    const enviar = e.target.closest("[data-enviar]");
    if (enviar) {
      registrar();
      const aviso = $("[data-enviado]", instrucoes);
      aviso.innerHTML = `Pedido <strong>${esc(estado.id)}</strong> pronto. Se o WhatsApp não abriu, chame <strong class="nw">${fmtFone(foneEquipe)}</strong> e informe esse número de pedido.`;
      aviso.hidden = false;
      novoPedido.hidden = false;
    }
  });

  // opcional: grava o pedido numa planilha (Apps Script). Sem endpoint, não faz nada.
  const registrar = () => {
    if (!C.endpoint) return;
    const o = Object.assign(pedido(), { pagina: location.href.split("#")[0], enviadoEm: new Date().toISOString() });
    try {
      const corpo = new Blob([JSON.stringify(o)], { type: "text/plain;charset=utf-8" });
      if (!(navigator.sendBeacon && navigator.sendBeacon(C.endpoint, corpo))) {
        fetch(C.endpoint, { method: "POST", body: JSON.stringify(o), headers: { "Content-Type": "text/plain;charset=utf-8" }, keepalive: true }).catch(() => {});
      }
    } catch (_) { /* sem planilha, o pedido segue pelo WhatsApp */ }
  };

  const gerarId = () => `UMD-${Date.now().toString(36).slice(-5).toUpperCase()}`;

  const irPara = (fase) => {
    Object.entries(fases).forEach(([k, el]) => { el.hidden = k !== fase; });
    const el = fases[fase];
    if (!reduceMotion) { el.classList.remove("entrando"); void el.offsetWidth; el.classList.add("entrando"); }
    const alvo = fase === "pagamento" ? $("[data-titulo-pagamento]") : $("#pedido-titulo");
    alvo.setAttribute("tabindex", "-1");
    alvo.focus({ preventScroll: true });
    $("#pedido").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (form.site.value) return; // anti-spam
    if (!validar()) return;
    if (!estado.id) estado.id = gerarId();
    renderResumo();
    renderPagamentos();
    renderInstrucoes();
    irPara("pagamento");
  });

  $("[data-editar]").addEventListener("click", () => irPara("escolha"));

  novoPedido.addEventListener("click", () => {
    form.reset();
    Object.assign(estado, { cor: "", foto: 0, tam: "", qtd: 1, pagamento: "", id: "" });
    novoPedido.hidden = true;
    instrucoes.innerHTML = "";
    mostrar((C.cores[0] || {}).id, 0);
    atualizarQtd(false);
    irPara("escolha");
  });
})();
