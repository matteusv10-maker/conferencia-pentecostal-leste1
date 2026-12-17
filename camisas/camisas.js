/* Camisa UMADESP 2027 · configuração em window.CAMISA (topo de camisas/index.html) */
(() => {
  "use strict";

  const C = Object.assign({
    cores: [], tamanhos: [], maxCamisas: 20, prazo: "", pagamentos: [], pix: {}, whatsapp: "", contato: "", endpoint: "", instagram: "",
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
  const contato = String(C.contato || "").trim();
  const corPor = (id) => C.cores.find((c) => c.id === id);

  $$("[data-instagram]").forEach((a) => { if (C.instagram) a.href = C.instagram; });

  const estado = { cor: "", tam: "", qtd: 1, pagamento: "", id: "" };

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

  /* ---------- cores: cada uma é um selinho serrilhado pintado com a cor ---------- */
  const coresBox = $("[data-cores]");
  coresBox.innerHTML = C.cores.map((c) => `<label class="cor" style="--c:${esc(c.hex)}">
        <input type="radio" name="cor" value="${esc(c.id)}">
        <span class="cor__caixa"><span class="cor__selo" aria-hidden="true"><span class="cor__papel"><i class="cor__amostra"></i></span></span><span class="cor__nome">${esc(c.nome)}</span></span>
      </label>`).join("");

  // o selo do topo troca para a foto da cor escolhida (some, carrega a nova e volta)
  const fotoVitrine = $("[data-foto-vitrine]");
  let trocaVez = 0;
  const trocarFoto = (c) => {
    if (!fotoVitrine || !c || !c.foto || fotoVitrine.getAttribute("src") === c.foto) return;
    const vez = ++trocaVez;
    const nova = new Image();
    nova.src = c.foto;
    const carregou = (nova.decode ? nova.decode() : Promise.resolve()).catch(() => {});
    const sumiu = reduceMotion ? Promise.resolve() : new Promise((ok) => { fotoVitrine.classList.add("trocando"); setTimeout(ok, 280); });
    Promise.all([carregou, sumiu]).then(() => {
      if (vez !== trocaVez) return;
      fotoVitrine.src = c.foto;
      fotoVitrine.alt = c.alt || `Camisa UMADESP 2027 na cor ${c.nome}`;
      requestAnimationFrame(() => fotoVitrine.classList.remove("trocando"));
    });
  };

  coresBox.addEventListener("change", (e) => {
    if (e.target.name !== "cor") return;
    estado.cor = e.target.value;
    blocoCor.removeAttribute("aria-invalid");
    $("#erro-cor").hidden = true;
    trocarFoto(corPor(estado.cor));
  });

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

  // textos da configuração: {whats} vira o número do WhatsApp e {contato}, o nome de quem atende (sem nome: "equipe")
  const nomeContato = esc(contato || "equipe");
  const textoCfg = (t) => esc(t)
    .replace(/\{contato\}/g, nomeContato)
    .replace(/\{whats\}/g, `<strong class="nw">${fmtFone(foneEquipe)}</strong>`);

  const renderPagamentos = () => {
    pagsBox.className = "pags";
    pagsBox.innerHTML = C.pagamentos.map((p) => {
      const total = temPreco(p.preco) ? brl(p.preco * estado.qtd) : "a definir";
      const unit = temPreco(p.preco) ? (estado.qtd > 1 ? `${brl(p.preco)} cada` : "por camisa") : "valor a definir";
      return `<label class="pag">
          <input type="radio" name="pagamento" value="${esc(p.id)}"${p.id === estado.pagamento ? " checked" : ""}>
          <span class="pag__radio" aria-hidden="true"></span>
          <span class="pag__info"><span class="pag__nome">${esc(p.nome)}</span>${p.detalhe ? `<span class="pag__det">${textoCfg(p.detalhe)}</span>` : ""}</span>
          <span class="pag__preco"><strong>${total}</strong><small>${unit}</small></span>
        </label>`;
    }).join("");
  };

  // forma: como a pessoa vai pagar de fato (ex.: "Débito" dentro da faixa do Pix)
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
    // fora do Pix a compra é finalizada com o contato: a mensagem já chega com a saudação e o pedido pronto
    const abertura = p.id === "pix" && !forma
      ? "Olá! Segue o comprovante do Pix referente à *camisa da UMADESP*."
      : `Olá${contato ? `, ${contato}` : ""}! Quero finalizar a compra da *camisa da UMADESP* e pagar com *${forma ? forma.charAt(0).toLowerCase() + forma.slice(1) : p.nome.toLowerCase()}*.`;
    return `${abertura}\n\n${linhas.join("\n")}`;
  };
  const linkWhats = (p, forma) => `https://wa.me/${C.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(mensagem(p, forma))}`;

  const renderInstrucoes = () => {
    const p = C.pagamentos.find((x) => x.id === estado.pagamento);
    if (!p) { instrucoes.innerHTML = ""; return; }
    const total = temPreco(p.preco) ? brl(p.preco * estado.qtd) : "a definir";
    const fone = fmtFone(foneEquipe);
    const rotulo = esc(p.rotuloTotal || "Total");
    if (p.id === "pix") {
      const outrasFormas = /d[ée]bito/i.test(p.nome)
        ? `<p class="alternativa">Vai pagar no débito? <a href="${linkWhats(p, "Débito")}" target="_blank" rel="noopener" data-enviar data-forma="Débito">Fale com a ${nomeContato} no WhatsApp</a> para finalizar a compra.</p>`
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
      // dinheiro e crédito: a compra é finalizada com o contato, pelo WhatsApp
      instrucoes.innerHTML = `<div class="outra entrando">
          <p class="outra__total">${rotulo} <strong>${total}</strong></p>
          <p>${p.instrucoes ? textoCfg(p.instrucoes) : `Fale com a ${nomeContato} no WhatsApp <strong class="nw">${fone}</strong> para finalizar a compra da sua camisa.`}</p>
          <a class="btn btn--claro btn--bloco" href="${linkWhats(p)}" target="_blank" rel="noopener" data-enviar><svg aria-hidden="true"><use href="#i-whats"/></svg> ${contato ? `Falar com a ${esc(contato)}` : "Enviar pedido no WhatsApp"}</a>
          <p class="nota">A mensagem já vai pronta com a cor, o tamanho, a quantidade e a forma de pagamento.</p>
          <p class="enviado" data-enviado hidden></p>
        </div>`;
    }
  };

  pagsBox.addEventListener("change", (e) => {
    if (e.target.name !== "pagamento") return;
    estado.pagamento = e.target.value;
    renderInstrucoes();
    registrar("pagamento");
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
      registrar("whatsapp", enviar.dataset.forma);
      const aviso = $("[data-enviado]", instrucoes);
      aviso.innerHTML = `Pedido <strong>${esc(estado.id)}</strong> pronto. Se o WhatsApp não abriu, chame <strong class="nw">${fmtFone(foneEquipe)}</strong> e informe esse número de pedido.`;
      aviso.hidden = false;
      novoPedido.hidden = false;
    }
  });

  // grava o pedido na planilha "CAMISAS UMADESP - LESTE 1" (Apps Script, ver apps-script/Camisas.gs).
  // etapa: "pagamento" (abriu a etapa 2 ou escolheu a forma de pagamento) ou "whatsapp" (tocou no botão do WhatsApp).
  // forma: o data-forma do botão tocado (ex.: "Débito"). Sem endpoint, não faz nada.
  const registrar = (etapa, forma) => {
    if (!C.endpoint) return;
    const o = Object.assign(pedido(forma), { etapa, pagina: location.href.split("#")[0], enviadoEm: new Date().toISOString() });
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
    registrar("pagamento"); // já entra na planilha ao tocar em "Ver preço e pagamento"
    irPara("pagamento");
  });

  $("[data-editar]").addEventListener("click", () => irPara("escolha"));

  /* ---------- computador: mede a altura do selo para ele acompanhar o cupom em qualquer tela (o CSS só usa isso a partir de 960px) ---------- */
  const vitrine = $(".vitrine");
  if (vitrine && "ResizeObserver" in window) {
    new ResizeObserver(() => {
      vitrine.style.setProperty("--vitrine-h", vitrine.offsetHeight + "px");
      vitrine.classList.add("medida");
    }).observe(vitrine);
  }

  /* ---------- vídeo na moldura do versículo: só baixa perto da tela, só toca à vista e fica parado (pôster) para quem reduz o movimento ---------- */
  const video = $("[data-video]");
  if (video && !reduceMotion && "IntersectionObserver" in window) {
    video.muted = true;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!video.getAttribute("src")) video.src = video.dataset.video;
        video.play().catch(() => {});
      } else if (!video.paused) video.pause();
    }, { rootMargin: "200px 0px" }).observe(video);
  }

  novoPedido.addEventListener("click", () => {
    form.reset();
    Object.assign(estado, { cor: "", tam: "", qtd: 1, pagamento: "", id: "" });
    novoPedido.hidden = true;
    instrucoes.innerHTML = "";
    atualizarQtd(false);
    irPara("escolha");
  });
})();
