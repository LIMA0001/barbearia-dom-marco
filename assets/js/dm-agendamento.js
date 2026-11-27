/*
 * Dom Marco — página de agendamento (agendar.html), na mesma guia.
 * Passos: barbeiro → serviço → dia → horário → dados → confirmado.
 * Entradas: agendar.html?servico=noivo  ·  agendar.html?profissional=jose
 */
(function () {
  "use strict";
  var A = window.DMAgenda;
  var raiz = document.getElementById("dmBook");
  if (!A || !raiz) return;

  var estado = { passo: 1, profId: null, servicoId: null, cat: null, data: null, hora: null, ultimo: null };
  var DIAS_A_FRENTE = 21;

  function $(sel) { return raiz.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(raiz.querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // ---------- 1: barbeiro ----------
  function montarPros() {
    $("#dmPros").innerHTML = A.PROFISSIONAIS.map(function (p) {
      var n = A.servicosDe(p.id).length;
      return '<button type="button" class="dm-pro" data-id="' + p.id + '" aria-pressed="false">' +
        '<img src="' + p.foto + '" alt="' + esc(p.nome) + '" loading="lazy" width="320" height="400">' +
        '<span class="dm-pro-info"><b>' + esc(p.nome) + "</b><small>" + n + " serviços</small></span>" +
        '<span class="dm-svc-check"><i class="fas fa-check"></i></span></button>';
    }).join("");
    $$(".dm-pro").forEach(function (b) {
      b.addEventListener("click", function () {
        estado.profId = b.getAttribute("data-id");
        var s = A.servico(estado.servicoId);
        if (s && s.prof.indexOf(estado.profId) < 0) estado.servicoId = null;
        estado.hora = null;
        marcar(".dm-pro", b);
        resumo();
        irPara(estado.servicoId ? 3 : 2);
      });
    });
  }

  // ---------- 2: serviço ----------
  function montarServicos() {
    var lista = A.servicosDe(estado.profId);
    var cats = A.CATEGORIAS.filter(function (c) { return lista.some(function (s) { return s.cat === c.id; }); });
    if (!estado.cat || !cats.some(function (c) { return c.id === estado.cat; })) {
      var sel = A.servico(estado.servicoId);
      estado.cat = sel ? sel.cat : cats[0].id;
    }
    $("#dmCats").innerHTML = cats.map(function (c) {
      return '<button type="button" class="dm-cat' + (c.id === estado.cat ? " is-on" : "") + '" data-cat="' + c.id + '" role="tab">' + esc(c.nome) + "</button>";
    }).join("");
    $$(".dm-cat").forEach(function (b) {
      b.addEventListener("click", function () { estado.cat = b.getAttribute("data-cat"); montarServicos(); });
    });
    var doCat = lista.filter(function (s) { return s.cat === estado.cat; });
    $("#dmServicos").innerHTML = doCat.map(function (s) {
      return '<button type="button" class="dm-svc' + (s.id === "noivo" ? " is-featured" : "") + (s.id === estado.servicoId ? " is-on" : "") + '" data-id="' + s.id + '" aria-pressed="' + (s.id === estado.servicoId) + '">' +
        '<span class="dm-svc-body"><b>' + esc(s.nome) + (s.popular ? ' <em class="dm-tag">mais pedido</em>' : "") + "</b>" +
        (s.desc ? "<small>" + esc(s.desc) + "</small>" : "") + "</span>" +
        '<span class="dm-price">' + esc(A.preco(s)) + "</span>" +
        '<span class="dm-svc-check"><i class="fas fa-check"></i></span></button>';
    }).join("");
    $$(".dm-svc").forEach(function (b) {
      b.addEventListener("click", function () {
        estado.servicoId = b.getAttribute("data-id");
        estado.hora = null;
        marcar(".dm-svc", b);
        resumo();
        irPara(3);
      });
    });
  }

  // ---------- 3: dia ----------
  function montarDias() {
    var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    var html = "", mes = -1;
    for (var i = 0; i < DIAS_A_FRENTE; i++) {
      var d = new Date(hoje.getTime()); d.setDate(hoje.getDate() + i);
      var iso = A.isoDia(d), abre = A.aberto(d);
      var livre = abre && A.horariosDoDia(iso, estado.servicoId, estado.profId).some(function (h) { return h.livre; });
      if (d.getMonth() !== mes) { mes = d.getMonth(); html += '<span class="dm-day-month">' + A.MESES[mes] + "</span>"; }
      html += '<button type="button" class="dm-day' + (livre ? "" : " is-off") + (iso === estado.data && livre ? " is-on" : "") + '" data-iso="' + iso + '"' + (livre ? "" : " disabled") + ">" +
        "<small>" + (i === 0 ? "hoje" : i === 1 ? "amanhã" : A.DIAS_CURTO[d.getDay()]) + "</small><b>" + d.getDate() + "</b>" +
        "<em>" + (abre ? (livre ? "livre" : "lotado") : "fechado") + "</em></button>";
    }
    $("#dmDias").innerHTML = html;
    $$(".dm-day:not(.is-off)").forEach(function (b) {
      b.addEventListener("click", function () {
        estado.data = b.getAttribute("data-iso");
        estado.hora = null;
        marcar(".dm-day", b);
        resumo();
        irPara(4);
      });
    });
  }

  // ---------- 4: horário ----------
  function montarHorarios() {
    var lista = A.horariosDoDia(estado.data, estado.servicoId, estado.profId);
    var g = { "Manhã": [], "Tarde": [], "Noite": [] };
    lista.forEach(function (h) { var m = A.minutos(h.hora); (m < 720 ? g["Manhã"] : m < 1080 ? g["Tarde"] : g["Noite"]).push(h); });
    var html = '<p class="dm-book-day">' + A.diaLongo(estado.data) + "</p>";
    Object.keys(g).forEach(function (k) {
      if (!g[k].length) return;
      html += '<div class="dm-slot-group"><span>' + k + '</span><div class="dm-slots">' + g[k].map(function (h) {
        return '<button type="button" class="dm-slot' + (h.livre ? "" : " is-off") + (h.hora === estado.hora ? " is-on" : "") + '" data-h="' + h.hora + '"' + (h.livre ? "" : " disabled") + ">" + h.hora + "</button>";
      }).join("") + "</div></div>";
    });
    $("#dmHorarios").innerHTML = html;
    $$(".dm-slot:not(.is-off)").forEach(function (b) {
      b.addEventListener("click", function () {
        estado.hora = b.getAttribute("data-h");
        marcar(".dm-slot", b);
        resumo();
        irPara(5);
      });
    });
  }

  // ---------- navegação ----------
  function marcar(sel, ativo) {
    $$(sel).forEach(function (el) { var on = el === ativo; el.classList.toggle("is-on", on); el.setAttribute("aria-pressed", on ? "true" : "false"); });
  }
  function podeIr(p) {
    if (p >= 2 && !estado.profId) return 1;
    if (p >= 3 && !estado.servicoId) return 2;
    if (p >= 4 && !estado.data) return 3;
    if (p >= 5 && !estado.hora) return 4;
    return p;
  }
  function irPara(p, semRolar, daHistoria) {
    p = podeIr(p);
    var anterior = estado.passo;
    estado.passo = p;
    if (p === 2) montarServicos();
    if (p === 3) montarDias();
    if (p === 4) montarHorarios();
    raiz.setAttribute("data-step", p);
    $$(".dm-panel").forEach(function (el) { el.hidden = +el.getAttribute("data-panel") !== p; });
    $$(".dm-step").forEach(function (el) {
      var n = +el.getAttribute("data-go");
      el.classList.toggle("is-on", n === p);
      el.classList.toggle("is-done", n < p && p < 6);
      el.disabled = p === 6 || podeIr(n) !== n;
    });
    $("#dmVoltar").hidden = p === 1 || p === 6;
    if (!semRolar) window.scrollTo({ top: 0, behavior: "smooth" });
    var foco = $('.dm-panel[data-panel="' + p + '"] .dm-h');
    if (foco) { foco.setAttribute("tabindex", "-1"); foco.focus({ preventScroll: true }); }
    // o "voltar" do celular volta um passo, sem sair da página
    if (!daHistoria && history.pushState) {
      if (p > anterior && p !== 6) history.pushState({ dmPasso: p }, "", location.pathname + location.search);
      else history.replaceState({ dmPasso: p }, "", location.pathname + location.search);
    }
  }
  window.addEventListener("popstate", function (e) {
    var p = e.state && e.state.dmPasso;
    if (estado.passo === 6) { reiniciar(); return; }
    irPara(p || 1, false, true);
  });

  function resumo() {
    var p = A.profissional(estado.profId), s = A.servico(estado.servicoId);
    $("#dmResPro").textContent = p ? p.nome : "—";
    $("#dmResServico").textContent = s ? s.nome : "—";
    $("#dmResValor").textContent = s ? A.preco(s) : "—";
    $("#dmResDia").textContent = estado.data ? A.diaCurto(estado.data) : "—";
    $("#dmResHora").textContent = estado.hora || "—";
    var f = $("#dmResFoto");
    if (p) { f.hidden = false; f.innerHTML = '<img src="' + p.foto + '" alt="" width="64" height="80"><span>' + esc(p.nome) + "</span>"; }
    else f.hidden = true;
  }

  // ---------- 5: dados → 6: confirmado ----------
  function confirmar(e) {
    e.preventDefault();
    var f = e.target, nome = f.nome.value.trim(), tel = f.tel.value.trim(), ok = true;
    f.nome.classList.toggle("is-err", !nome); if (!nome) ok = false;
    f.tel.classList.toggle("is-err", !A.telValido(tel)); if (!A.telValido(tel)) ok = false;
    $("#dmErro").hidden = ok;
    if (!ok) return;
    var livre = A.horariosDoDia(estado.data, estado.servicoId, estado.profId).some(function (h) { return h.hora === estado.hora && h.livre; });
    if (!livre) { estado.hora = null; resumo(); irPara(4); return; }

    var s = A.servico(estado.servicoId), p = A.profissional(estado.profId);
    var ag = {
      id: A.novoId(), profId: p.id, profissional: p.nome, servicoId: s.id, servico: s.nome, data: estado.data, hora: estado.hora,
      nome: nome.slice(0, 60), tel: A.telNormal(tel), obs: f.obs.value.trim().slice(0, 200),
      status: "confirmado", origem: "site", criadoEm: new Date().toISOString()
    };
    A.adicionar(ag);
    estado.ultimo = ag;
    try { localStorage.setItem("dm_cliente", JSON.stringify({ nome: ag.nome, tel: tel })); } catch (x) {}
    $("#dmOkTexto").innerHTML = "<b>" + esc(s.nome) + "</b><br>com " + esc(p.nome) + " · " + A.diaLongo(ag.data) + " às " + ag.hora +
      '<br><span class="dm-ok-valor">' + esc(A.preco(s)) + "</span>";
    $("#dmEnviar").setAttribute("href", A.linkWhats(A.BARBEARIA_WHATS, A.mensagemBarbeiro(ag)));
    f.reset();
    irPara(6);
  }

  function reiniciar() {
    estado = { passo: 1, profId: estado.profId, servicoId: null, cat: null, data: null, hora: null, ultimo: null };
    preencherCliente(); resumo(); irPara(estado.profId ? 2 : 1);
  }
  function preencherCliente() {
    try { var c = JSON.parse(localStorage.getItem("dm_cliente") || "null"); if (c) { $("#dmForm").nome.value = c.nome || ""; $("#dmForm").tel.value = c.tel || ""; } } catch (x) {}
  }

  function init() {
    montarPros();
    $$(".dm-step").forEach(function (b) { b.addEventListener("click", function () { irPara(+b.getAttribute("data-go")); }); });
    $("#dmVoltar").addEventListener("click", function () { irPara(estado.passo - 1); });
    $("#dmForm").addEventListener("submit", confirmar);
    $("#dmForm").tel.addEventListener("input", function (e) { A.mascara(e.target); });
    $("#dmNovo").addEventListener("click", reiniciar);
    $("#dmIcs").addEventListener("click", function () { if (estado.ultimo) A.baixarIcs(estado.ultimo, false); });
    preencherCliente();

    var q = new URLSearchParams(location.search);
    if (A.servico(q.get("servico"))) estado.servicoId = q.get("servico");
    if (A.profissional(q.get("profissional"))) {
      estado.profId = q.get("profissional");
      marcar(".dm-pro", $('.dm-pro[data-id="' + estado.profId + '"]'));
    }
    resumo();
    irPara(estado.profId ? (estado.servicoId ? 3 : 2) : 1, true);
  }
  init();
}());
