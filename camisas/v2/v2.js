/* Camisetas do Congresso UMADESP 2027 · versão 2. Configuração em window.CAMISA (topo de camisas/v2/index.html).
   Mesmos dados do formulário do umadesp.vercel.app (nome, igreja, regional, tamanho e cor) e a mesma mensagem no mesmo WhatsApp.
   O botão do WhatsApp só libera com tudo preenchido; no toque, o pedido é gravado na planilha CAMISETAS UMADESP 27 e o WhatsApp abre com a mensagem pronta. */
(() => {
  "use strict";

  const C = Object.assign({ cores: [], tamanhos: { adulto: [], infantil: [] }, prazo: "", whatsapp: "", endpoint: "", instagram: "" }, window.CAMISA || {});

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const limpo = (el) => el.value.trim().replace(/\s+/g, " ");
  const corPor = (id) => C.cores.find((c) => c.id === id);
  // nº do pedido: UMD- + 4 letras do relógio + 2 sorteadas (o mesmo nº liga a mensagem do WhatsApp à linha da planilha)
  const gerarId = () => `UMD-${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 4).padEnd(2, "0")}`.toUpperCase();

  $$("[data-instagram]").forEach((a) => { if (C.instagram) a.href = C.instagram; });

  const estado = { cor: "", tam: "", id: gerarId() };
  const form = $("[data-form]");
  const fases = { escolha: $('[data-fase="escolha"]'), enviado: $('[data-fase="enviado"]'), encerrado: $('[data-fase="encerrado"]') };
  const blocoCor = $("[data-bloco-cor]");
  const blocoTam = $("[data-bloco-tam]");
  const enviar = $("[data-enviar]");

  /* ---------- prazo ---------- */
  const hojeBR = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(C.prazo) && hojeBR() > C.prazo) {
    const [, mm, dd] = C.prazo.split("-");
    $("[data-encerrado-texto]").textContent = `Os pedidos da camiseta foram aceitos até ${dd}/${mm}. Fique de olho no Instagram da UMADESP para novidades.`;
    fases.escolha.hidden = true;
    fases.encerrado.hidden = false;
  }

  /* ---------- cores: cada uma é um selinho serrilhado pintado com a cor ---------- */
  const coresBox = $("[data-cores]");
  coresBox.innerHTML = C.cores.map((c) => `<label class="cor" style="--c:${esc(c.hex)}">
        <input type="radio" name="cor" value="${esc(c.id)}">
        <span class="cor__caixa"><span class="cor__selo" aria-hidden="true"><span class="cor__papel"><i class="cor__amostra"></i></span></span><span class="cor__nome">${esc(c.nome)}</span></span>
      </label>`).join("");

  // o selo do topo troca para a foto da cor escolhida (AVIF onde o navegador abre, WebP nos outros)
  const fotoVitrine = $("[data-foto-vitrine]");
  const fonteAvif = $("[data-foto-avif]");
  let trocaVez = 0;
  const trocarFoto = (c) => {
    if (!fotoVitrine || !c || !c.foto || fotoVitrine.dataset.foto === c.foto) return;
    fotoVitrine.dataset.foto = c.foto;
    const vez = ++trocaVez;
    // baixa antes no mesmo formato que o navegador escolheu para a foto do topo
    const avif = !!fonteAvif && /\.avif(\?|$)/.test(fotoVitrine.currentSrc || "");
    const pre = new Image();
    pre.src = `${c.foto}.${avif ? "avif" : "webp"}`;
    const carregou = (pre.decode ? pre.decode() : Promise.resolve()).catch(() => {});
    const sumiu = reduceMotion ? Promise.resolve() : new Promise((ok) => { fotoVitrine.classList.add("trocando"); setTimeout(ok, 280); });
    Promise.all([carregou, sumiu]).then(() => {
      if (vez !== trocaVez) return;
      if (fonteAvif) fonteAvif.srcset = `${c.foto}.avif`;
      fotoVitrine.src = `${c.foto}.webp`;
      fotoVitrine.alt = c.alt || `Camiseta UMADESP 2027 na cor ${c.nome}`;
      requestAnimationFrame(() => fotoVitrine.classList.remove("trocando"));
    });
  };
  if (fotoVitrine) fotoVitrine.dataset.foto = (C.cores[0] || {}).foto || "";

  coresBox.addEventListener("change", (e) => {
    if (e.target.name !== "cor") return;
    estado.cor = e.target.value;
    marcarErro(blocoCor, "erro-cor", false);
    trocarFoto(corPor(estado.cor));
    atualizarLink();
  });

  /* ---------- tamanhos: adulto e infantil, com a medida da peça escolhida ---------- */
  const MEDIDAS = {};
  ["adulto", "infantil"].forEach((grupo) => {
    $(`[data-tamanhos="${grupo}"]`).innerHTML = (C.tamanhos[grupo] || []).map(([t, l, c]) => {
      const nome = grupo === "infantil" ? `Infantil ${t}` : t;
      MEDIDAS[nome] = { l, c };
      return `<label class="tam"><input type="radio" name="tamanho" value="${esc(nome)}"${grupo === "infantil" ? ` aria-label="${esc(nome)}"` : ""}><span>${esc(t)}</span></label>`;
    }).join("");
  });
  const medida = $("[data-medida]");
  const MEDIDA_PADRAO = "Medidas em largura × comprimento.";
  const medidaTexto = (t) => `${t} (${MEDIDAS[t].l} × ${MEDIDAS[t].c} cm)`;
  const mostrarMedida = () => {
    if (!estado.tam) { medida.textContent = MEDIDA_PADRAO; return; }
    const m = MEDIDAS[estado.tam];
    medida.innerHTML = `<b>${esc(estado.tam)}</b> · largura ${m.l} cm × comprimento ${m.c} cm`;
  };

  // primeiro passo: adulto, infantil ou os dois. Cada um abre a sua grade; o pedido continua sendo de 1 tamanho
  const faixas = $$('input[name="idade"]', blocoTam);
  const grades = $$("[data-grade]", blocoTam);
  const abrirGrades = () => {
    const abertas = faixas.filter((f) => f.checked).map((f) => f.value);
    grades.forEach((g) => { g.hidden = !abertas.includes(g.dataset.grade); });
    // com uma grade só, o nome dela já está no botão de cima; com as duas, cada uma mostra o seu
    $$(".grupo", blocoTam).forEach((p) => p.classList.toggle("sr-only", abertas.length < 2));
    $("[data-dica-dois]").hidden = abertas.length < 2;
    medida.hidden = !abertas.length;
    // o tamanho marcado ficou numa grade que fechou: desmarca
    const marcado = $('input[name="tamanho"]:checked', blocoTam);
    if (marcado && marcado.closest("[data-grade]").hidden) {
      marcado.checked = false;
      estado.tam = "";
      medida.textContent = MEDIDA_PADRAO;
      atualizarLink();
    }
  };

  blocoTam.addEventListener("change", (e) => {
    if (e.target.name === "idade") {
      abrirGrades();
      if (faixas.some((f) => f.checked)) marcarErro(blocoTam, "erro-tam", false);
      return;
    }
    if (e.target.name !== "tamanho") return;
    estado.tam = e.target.value;
    marcarErro(blocoTam, "erro-tam", false);
    mostrarMedida();
    atualizarLink();
  });

  /* ---------- nome, igreja e regional ---------- */
  const nome = $("#f-nome");
  const igreja = $("#f-igreja");
  const regional = $("#f-regional");
  const campos = [[nome, "erro-nome"], [igreja, "erro-igreja"], [regional, "erro-regional"]];

  function marcarErro(el, idErro, mostrar) {
    el.setAttribute("aria-invalid", mostrar ? "true" : "false");
    if (mostrar) el.setAttribute("aria-errormessage", idErro); else el.removeAttribute("aria-errormessage");
    $(`#${idErro}`).hidden = !mostrar;
  }
  campos.forEach(([el, id]) => el.addEventListener("input", () => {
    if (el.getAttribute("aria-invalid") === "true") marcarErro(el, id, false);
    atualizarLink();
  }));

  // o que conta como preenchido (vale para travar o botão e para os avisos de erro)
  const regras = () => {
    const palavras = limpo(nome).split(" ").filter(Boolean).length;
    return { cor: !!estado.cor, tam: !!estado.tam, nome: palavras >= 2, igreja: limpo(igreja).length >= 2, regional: limpo(regional).length >= 1, palavras };
  };
  // o que ainda falta, na ordem da tela (sem mostrar erro): vira a nota embaixo do botão
  const faltando = () => {
    const ok = regras();
    return [!ok.cor && "cor", !ok.tam && "tamanho", !ok.nome && (ok.palavras ? "sobrenome" : "nome completo"), !ok.igreja && "igreja", !ok.regional && "regional"].filter(Boolean);
  };
  const lista = (itens) => itens.length < 2 ? itens.join("") : `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;

  const validar = () => {
    const ok = regras();
    // sem adulto nem infantil marcado, o aviso diz por onde começar; com a grade aberta, só falta o tamanho
    const semFaixa = !faixas.some((f) => f.checked);
    $("#erro-tam").textContent = semFaixa ? "Escolha adulto ou infantil e depois o tamanho." : "Escolha o tamanho.";
    marcarErro(blocoCor, "erro-cor", !ok.cor);
    marcarErro(blocoTam, "erro-tam", !ok.tam);
    marcarErro(nome, "erro-nome", !ok.nome);
    marcarErro(igreja, "erro-igreja", !ok.igreja);
    marcarErro(regional, "erro-regional", !ok.regional);
    const tamPrimeiro = semFaixa ? faixas[0] : $('[data-grade]:not([hidden]) input[name="tamanho"]', blocoTam);
    const primeiro = !ok.cor ? $('input[name="cor"]') : !ok.tam ? tamPrimeiro : !ok.nome ? nome : !ok.igreja ? igreja : !ok.regional ? regional : null;
    if (primeiro) {
      primeiro.focus({ preventScroll: true });
      (primeiro.closest(".campo") || primeiro).scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      return false;
    }
    return true;
  };

  /* ---------- a mensagem: a mesma do umadesp.vercel.app, com o nº do pedido no fim ---------- */
  const pedido = () => ({
    id: estado.id,
    nome: limpo(nome),
    igreja: limpo(igreja),
    regional: limpo(regional),
    tamanho: estado.tam,
    medidas: estado.tam ? `${MEDIDAS[estado.tam].l} × ${MEDIDAS[estado.tam].c} cm` : "",
    cor: (corPor(estado.cor) || {}).nome || "",
  });
  const mensagem = (o) => `*Pedido de Camiseta – Congresso UMADESP 2027*\n\n` +
    `*Nome:* ${o.nome}\n` +
    `*Igreja:* ${o.igreja}\n` +
    `*Regional:* ${o.regional}\n` +
    `*Tamanho:* ${o.tamanho ? medidaTexto(o.tamanho) : ""}\n` +
    `*Cor:* ${o.cor}\n` +
    `*Nº do pedido:* ${o.id}`;
  const linkWhats = () => `https://wa.me/${C.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(mensagem(pedido()))}`;
  // o botão só vira link do WhatsApp com tudo preenchido. Antes disso ele fica apagado, não abre nada (nem segurando
  // ou abrindo em outra aba) e a nota embaixo diz o que falta; tocar nele mostra os avisos nos campos
  const notaEnvio = $("[data-nota-envio]");
  const NOTA_PRONTA = "Abre o WhatsApp com a mensagem pronta. É só tocar em enviar.";
  function atualizarLink() {
    const falta = faltando();
    if (falta.length) {
      enviar.href = "#pedido";
      enviar.removeAttribute("target");
      enviar.setAttribute("aria-disabled", "true");
      notaEnvio.textContent = `Para liberar o envio, falta: ${lista(falta)}.`;
    } else {
      enviar.href = linkWhats();
      enviar.target = "_blank";
      enviar.removeAttribute("aria-disabled");
      notaEnvio.textContent = NOTA_PRONTA;
    }
  }

  // grava o pedido na planilha CAMISETAS UMADESP 27 (Apps Script, ver apps-script/CamisetasV2.gs). Sem endpoint, não faz nada.
  const registrar = () => {
    if (!C.endpoint) return;
    const o = Object.assign({ versao: 2 }, pedido(), { pagina: location.href.split("#")[0], enviadoEm: new Date().toISOString() });
    try {
      const corpo = new Blob([JSON.stringify(o)], { type: "text/plain;charset=utf-8" });
      if (!(navigator.sendBeacon && navigator.sendBeacon(C.endpoint, corpo))) {
        fetch(C.endpoint, { method: "POST", body: JSON.stringify(o), headers: { "Content-Type": "text/plain;charset=utf-8" }, keepalive: true }).catch(() => {});
      }
    } catch (_) { /* sem planilha, o pedido segue pelo WhatsApp */ }
  };

  /* ---------- fases do cupom ---------- */
  const irPara = (fase) => {
    Object.entries(fases).forEach(([k, el]) => { el.hidden = k !== fase; });
    const el = fases[fase];
    if (!reduceMotion) { el.classList.remove("entrando"); void el.offsetWidth; el.classList.add("entrando"); }
    const alvo = fase === "enviado" ? $("[data-titulo-enviado]") : $("#pedido-titulo");
    alvo.focus({ preventScroll: true });
    $("#pedido").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  const renderEnviado = () => {
    const o = pedido();
    const c = corPor(estado.cor) || {};
    $("[data-resumo]").innerHTML = `<dl>
      <div><dt>Cor</dt><dd><span class="resumo__cor"><i style="--c:${esc(c.hex || "")}"></i>${esc(o.cor)}</span></dd></div>
      <div><dt>Tamanho</dt><dd>${esc(medidaTexto(o.tamanho))}</dd></div>
      <div><dt>Nome</dt><dd>${esc(o.nome)}</dd></div>
      <div><dt>Igreja</dt><dd>${esc(o.igreja)}</dd></div>
      <div><dt>Regional</dt><dd>${esc(o.regional)}</dd></div>
      <div><dt>Pedido</dt><dd>${esc(o.id)}</dd></div>
    </dl>`;
    $("[data-enviado]").innerHTML = `Agora é só tocar em enviar no WhatsApp. Se ele não abriu, <a href="${esc(linkWhats())}" target="_blank" rel="noopener" data-reabrir>abra a mensagem de novo</a>.`;
  };

  // o botão é um link para o WhatsApp (abre em outra aba, como no umadesp.vercel.app): só segue com tudo preenchido
  enviar.addEventListener("click", (e) => {
    atualizarLink();
    if (form.site.value || enviar.hasAttribute("aria-disabled")) {
      e.preventDefault();
      if (!form.site.value) validar();
      return;
    }
    registrar();
    renderEnviado();
    setTimeout(() => irPara("enviado"), 60); // depois que o navegador seguiu o link
  });
  // "Abrir de novo" também conta como confirmação (mesmo nº de pedido: a planilha atualiza a mesma linha)
  fases.enviado.addEventListener("click", (e) => { if (e.target.closest("[data-reabrir]")) registrar(); });

  // Enter: passa para o próximo campo; no último, envia
  form.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.target.tagName !== "INPUT" || e.target.type !== "text") return;
    e.preventDefault();
    const i = campos.findIndex(([el]) => el === e.target);
    if (i >= 0 && i < campos.length - 1) campos[i + 1][0].focus();
    else enviar.click();
  });
  form.addEventListener("submit", (e) => e.preventDefault());

  const sincronizar = () => {
    const cor = $('input[name="cor"]:checked');
    estado.cor = cor ? cor.value : "";
    if (cor) trocarFoto(corPor(estado.cor));
    abrirGrades();
    const tam = $('input[name="tamanho"]:checked', blocoTam);
    estado.tam = tam ? tam.value : "";
    mostrarMedida();
    atualizarLink();
  };
  sincronizar();
  addEventListener("pageshow", sincronizar);

  $("[data-editar]").addEventListener("click", () => irPara("escolha"));
  $("[data-novo]").addEventListener("click", () => {
    // outro pedido: nº novo; a igreja e a regional continuam preenchidas
    estado.id = gerarId();
    estado.cor = ""; estado.tam = "";
    $$('input[name="cor"], input[name="tamanho"], input[name="idade"]').forEach((r) => { r.checked = false; });
    nome.value = "";
    medida.textContent = MEDIDA_PADRAO;
    abrirGrades();
    atualizarLink();
    irPara("escolha");
  });

  /* ---------- computador: mede a altura do selo para ele acompanhar o cupom em qualquer tela ---------- */
  const vitrine = $(".vitrine");
  if (vitrine && "ResizeObserver" in window) {
    new ResizeObserver(() => {
      vitrine.style.setProperty("--vitrine-h", vitrine.offsetHeight + "px");
      vitrine.classList.add("medida");
    }).observe(vitrine);
  }

  /* ---------- vídeo na moldura do versículo: só baixa perto da tela e com internet boa; parado (pôster) para quem reduz o movimento ---------- */
  const video = $("[data-video]");
  const rede = navigator.connection || {};
  const economiza = rede.saveData || /(^|-)2g|3g/.test(rede.effectiveType || "");
  if (video && !reduceMotion && !economiza && "IntersectionObserver" in window) {
    video.muted = true;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        if (!video.dataset.carregado) {
          video.dataset.carregado = "1";
          $$("source[data-src]", video).forEach((s) => { s.src = s.dataset.src; });
          video.load();
        }
        video.play().catch(() => {});
      } else if (!video.paused) video.pause();
    }, { rootMargin: "200px 0px" }).observe(video);
  }
})();
