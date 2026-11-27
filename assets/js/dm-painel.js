/*
 * Dom Marco — agenda do barbeiro.
 * Importa agendamentos que chegam pelo link do WhatsApp (#id=..&s=..&d=..&h=..),
 * lista por dia, destaca o próximo e avisa quando o horário está perto.
 */
(function () {
  "use strict";
  var A = window.DMAgenda;
  var filtro = "proximos";
  var PROF = (function () { var id = new URLSearchParams(location.search).get("profissional"); return A.profissional(id) ? id : null; }());
  function doProf(a) { return !PROF || a.profId === PROF; }
  var CHAVE_AVISOS = "dm_avisados_v1";

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s || "").replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function quando(ag) { return A.dataDe(ag.data, ag.hora); }
  function ativos() { return A.ler().filter(function (a) { return a.status !== "cancelado" && doProf(a); }); }

  function falta(ms) {
    var min = Math.round(ms / 60000);
    if (min < 1) return "agora";
    if (min < 60) return "em " + min + " min";
    var h = Math.floor(min / 60), m = min % 60;
    if (h < 24) return "em " + h + "h" + (m ? (m < 10 ? "0" : "") + m : "");
    var d = Math.round(h / 24);
    return d === 1 ? "amanhã" : "em " + d + " dias";
  }

  function toast(txt) {
    var t = $("pnToast");
    t.innerHTML = txt; t.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.hidden = true; }, 5000);
  }

  // ---- importa do link ----
  function importar() {
    if (!location.hash || location.hash.length < 5) return;
    var ag = A.lerLink(location.hash);
    history.replaceState(null, "", location.pathname + location.search);
    if (!ag) return;
    var r = A.adicionar(ag);
    toast(r.novo
      ? '<i class="fas fa-check"></i> <b>' + esc(ag.nome || "Cliente") + "</b> adicionado: " + esc(ag.servico) + ", " + A.diaCurto(ag.data) + " às " + ag.hora
      : '<i class="far fa-info-circle"></i> Esse agendamento já estava na sua agenda.');
  }

  // ---- topo ----
  function cabecalho() {
    var agora = new Date();
    $("pnHoje").textContent = A.diaLongo(A.isoDia(agora));
    var h = agora.getHours();
    $("pnSaudacao").textContent = (h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite") + ", " + (PROF ? A.profissional(PROF).nome : "equipe Dom Marco");
    var hoje = A.isoDia(agora);
    var am = new Date(agora); am.setDate(am.getDate() + 1);
    var sete = new Date(agora.getTime() + 7 * 86400000);
    var lista = ativos();
    $("pnQtHoje").textContent = lista.filter(function (a) { return a.data === hoje; }).length;
    $("pnQtAmanha").textContent = lista.filter(function (a) { return a.data === A.isoDia(am); }).length;
    $("pnQtSemana").textContent = lista.filter(function (a) { var q = quando(a); return q >= agora && q <= sete; }).length;
  }

  // ---- próximo + alerta ----
  function proximo() {
    var agora = new Date();
    var futuros = ativos().filter(function (a) { return quando(a) > new Date(agora.getTime() - 30 * 60000) && a.status !== "concluido"; });
    var p = futuros[0];
    var box = $("pnProximo"), alerta = $("pnAlerta");
    if (!p) { box.hidden = true; alerta.hidden = true; return; }
    var ms = quando(p) - agora;
    box.hidden = false;
    box.innerHTML = '<span class="pn-next-k">Próximo atendimento · ' + falta(ms) + "</span>" +
      '<div class="pn-next-row"><b class="pn-next-h">' + p.hora + "</b><div><strong>" + esc(p.servico) + "</strong><span>" +
      esc(p.nome || "Cliente") + " · " + A.diaCurto(p.data) + "</span></div></div>";
    if (ms <= 24 * 3600000) {
      alerta.hidden = false;
      alerta.className = "pn-alert" + (ms <= 3600000 ? " is-urgent" : "");
      alerta.innerHTML = '<i class="fas fa-bell"></i><div><b>' + (ms <= 3600000 ? "Atenção: " : "Lembrete: ") + esc(p.servico) + " " + falta(ms) + "</b><span>" +
        esc(p.nome || "Cliente") + " · " + A.diaCurto(p.data) + " às " + p.hora + "</span></div>";
    } else {
      alerta.hidden = true;
    }
  }

  // ---- lista ----
  function cartao(ag) {
    var agora = new Date();
    var q = quando(ag);
    var passado = q < agora;
    var cls = "pn-card" + (ag.status === "concluido" ? " is-done" : "") + (ag.status === "cancelado" ? " is-cancel" : "") + (!passado && q - agora <= 3600000 ? " is-soon" : "");
    var zapCliente = ag.tel ? A.linkWhats(ag.tel, "Olá, " + (ag.nome || "") + "! Aqui é da Barbearia Dom Marco. Confirmando seu horário: " + ag.servico + ", " + A.diaLongo(ag.data) + " às " + ag.hora + ". Até lá!") : null;
    var gcal = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(ag.servico + " · " + (ag.nome || "Cliente")) +
      "&dates=" + gdata(q) + "/" + gdata(new Date(q.getTime() + ((A.servico(ag.servicoId) || { dur: 30 }).dur) * 60000)) +
      "&details=" + encodeURIComponent("WhatsApp do cliente: " + A.telBonito(ag.tel) + (ag.obs ? "\nObs.: " + ag.obs : ""));
    var status = ag.status === "concluido" ? '<em class="pn-tag is-ok">concluído</em>' : ag.status === "cancelado" ? '<em class="pn-tag is-x">cancelado</em>' : (passado ? '<em class="pn-tag">aguardando baixa</em>' : '<em class="pn-tag is-soon">' + falta(q - agora) + "</em>");
    return '<article class="' + cls + '" data-id="' + ag.id + '">' +
      '<div class="pn-card-h"><b>' + ag.hora + "</b>" + status + "</div>" +
      '<div class="pn-card-b"><strong>' + esc(ag.servico) + ' <em class="pn-val">' + esc(A.preco(A.servico(ag.servicoId))) + "</em></strong>" +
      "<span>" + esc(ag.nome || "Cliente") + (ag.tel ? " · " + A.telBonito(ag.tel) : "") + "</span>" +
      (!PROF && ag.profissional ? '<span class="pn-with">com ' + esc(ag.profissional) + "</span>" : "") +
      (ag.obs ? '<p class="pn-obs">“' + esc(ag.obs) + "”</p>" : "") + "</div>" +
      '<div class="pn-actions">' +
        (zapCliente ? '<a href="' + zapCliente + '" class="pn-btn is-wa"><i class="fab fa-whatsapp"></i> Confirmar</a>' : "") +
        '<button type="button" class="pn-btn" data-act="ics"><i class="far fa-calendar-plus"></i> Lembrete</button>' +
        '<a href="' + gcal + '" class="pn-btn"><i class="fab fa-google"></i> Agenda</a>' +
        (ag.status === "confirmado" ? '<button type="button" class="pn-btn" data-act="ok"><i class="far fa-check"></i> Concluir</button>' : "") +
        (ag.status !== "cancelado" ? '<button type="button" class="pn-btn is-ghost" data-act="cancel" aria-label="Cancelar"><i class="far fa-times"></i></button>'
                                   : '<button type="button" class="pn-btn is-ghost" data-act="del" aria-label="Apagar"><i class="far fa-trash-alt"></i></button>') +
      "</div></article>";
  }
  function gdata(d) {
    return d.getFullYear() + A.pad(d.getMonth() + 1) + A.pad(d.getDate()) + "T" + A.pad(d.getHours()) + A.pad(d.getMinutes()) + "00";
  }

  function lista() {
    var agora = new Date(), hoje = A.isoDia(agora);
    var todos = A.ler().filter(doProf);
    var sel = todos.filter(function (a) {
      if (filtro === "hoje") return a.data === hoje;
      if (filtro === "historico") return quando(a) < agora || a.status !== "confirmado";
      return a.status === "confirmado" && quando(a) > new Date(agora.getTime() - 60 * 60000);
    });
    if (filtro === "historico") sel.reverse();
    var el = $("pnLista");
    if (!sel.length) {
      el.innerHTML = '<div class="pn-empty"><i class="far fa-calendar"></i><b>' +
        (filtro === "hoje" ? "Nenhum atendimento hoje" : filtro === "historico" ? "Nada no histórico ainda" : "Nenhum horário marcado") +
        "</b><span>Quando um cliente agendar pelo site, a confirmação chega no WhatsApp da barbearia com um link. Toque nele para o horário aparecer aqui.</span>" +
        '<a href="agendar.html' + (PROF ? "?profissional=" + PROF : "") + '" class="pn-btn is-gold">Fazer um agendamento de teste</a></div>';
      return;
    }
    var html = "", dia = "";
    sel.forEach(function (a) {
      if (a.data !== dia) {
        dia = a.data;
        var rot = a.data === hoje ? "Hoje" : A.diaLongo(a.data);
        html += '<h2 class="pn-day">' + esc(rot) + "</h2>";
      }
      html += cartao(a);
    });
    el.innerHTML = html;
  }

  function render() { cabecalho(); proximo(); lista(); }

  // ---- ações ----
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b) return;
    var id = b.closest(".pn-card").getAttribute("data-id");
    var ag = A.ler().filter(function (a) { return a.id === id; })[0];
    if (!ag) return;
    var act = b.getAttribute("data-act");
    if (act === "ics") { A.baixarIcs(ag, true); return; }
    if (act === "ok") A.atualizar(id, { status: "concluido" });
    if (act === "cancel" && confirm("Cancelar o horário de " + (ag.nome || "cliente") + " (" + ag.hora + ")?")) A.atualizar(id, { status: "cancelado" });
    if (act === "del" && confirm("Apagar este registro?")) A.remover(id);
    render();
  });

  Array.prototype.forEach.call(document.querySelectorAll(".pn-tabs button"), function (b) {
    b.addEventListener("click", function () {
      filtro = b.getAttribute("data-f");
      Array.prototype.forEach.call(document.querySelectorAll(".pn-tabs button"), function (x) { x.classList.toggle("is-on", x === b); });
      lista();
    });
  });

  // ---- avisos (notificação do navegador, com a página aberta) ----
  function avisosLigados() { return "Notification" in window && Notification.permission === "granted"; }
  function botaoAvisos() {
    var b = $("pnAvisos");
    if (!("Notification" in window)) { b.hidden = true; return; }
    b.classList.toggle("is-on", avisosLigados());
    b.querySelector("span").textContent = avisosLigados() ? "Avisos ativos" : "Ativar avisos";
  }
  $("pnAvisos").addEventListener("click", function () {
    if (!("Notification" in window)) return;
    Notification.requestPermission().then(function () {
      botaoAvisos();
      if (avisosLigados()) toast('<i class="fas fa-bell"></i> Avisos ativos: 1 dia e 1 hora antes de cada horário, com esta página aberta.');
    });
  });

  function verificarAvisos() {
    var avisados;
    try { avisados = JSON.parse(localStorage.getItem(CHAVE_AVISOS) || "{}"); } catch (e) { avisados = {}; }
    var agora = new Date();
    ativos().forEach(function (a) {
      if (a.status !== "confirmado") return;
      var ms = quando(a) - agora;
      [["1d", 24 * 3600000], ["1h", 3600000]].forEach(function (j) {
        var k = a.id + ":" + j[0];
        if (ms > 0 && ms <= j[1] && !avisados[k]) {
          avisados[k] = 1;
          var txt = a.servico + " " + falta(ms) + " · " + (a.nome || "Cliente") + " às " + a.hora;
          if (avisosLigados()) { try { new Notification("Dom Marco · lembrete", { body: txt, tag: k }); } catch (e) {} }
        }
      });
    });
    try { localStorage.setItem(CHAVE_AVISOS, JSON.stringify(avisados)); } catch (e) {}
  }

  window.addEventListener("hashchange", function () { importar(); render(); });
  window.addEventListener("storage", render);

  function montarPros() {
    var el = $("pnPros"); if (!el) return;
    var itens = [{ id: "", nome: "Todos" }].concat(A.PROFISSIONAIS);
    el.innerHTML = itens.map(function (p) {
      var on = (p.id || null) === PROF;
      return '<a href="agenda.html' + (p.id ? "?profissional=" + p.id : "") + '" class="' + (on ? "is-on" : "") + '">' +
        (p.foto ? '<img src="' + p.foto + '" alt="">' : '<i class="fas fa-users"></i>') + "<span>" + esc(p.nome) + "</span></a>";
    }).join("");
    document.title = (PROF ? "Agenda do " + A.profissional(PROF).nome : "Agenda da equipe") + " | Dom Marco";
  }

  montarPros();
  importar();
  botaoAvisos();
  render();
  verificarAvisos();
  setInterval(function () { proximo(); cabecalho(); verificarAvisos(); }, 60000);
}());
