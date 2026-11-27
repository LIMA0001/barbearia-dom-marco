/*
 * Dom Marco — núcleo da agenda (usado pela página de agendamento e pela agenda do barbeiro).
 * Serviços, valores e profissionais: agenda online da barbearia (minhaagenda.digital/DomMarcoBarbearia,
 * consultada em 27/11/2026). Horários: grade de 30 min, ter a sex 9h–19h30 e sáb 8h–18h (ficha do Google).
 * Demonstração sem servidor: os agendamentos ficam guardados no navegador (localStorage). O barbeiro
 * recebe cada agendamento pelo WhatsApp com um link que grava o horário na agenda do aparelho dele.
 */
(function (w) {
  "use strict";

  var BARBEARIA_WHATS = "5519999822364";
  var CHAVE = "dm_agenda_v2";

  var HORARIO = {
    2: ["09:00", "19:30"], 3: ["09:00", "19:30"], 4: ["09:00", "19:30"],
    5: ["09:00", "19:30"], 6: ["08:00", "18:00"]
  };
  var PASSO_MIN = 30;

  var PROFISSIONAIS = [
    { id: "jose", nome: "José", foto: "assets/images/dommarco/prof-jose.jpg" },
    { id: "marco", nome: "Marco", foto: "assets/images/dommarco/prof-marco.jpg" },
    { id: "joao", nome: "João", foto: "assets/images/dommarco/prof-joao.jpg" }
  ];
  var TODOS = ["jose", "marco", "joao"];
  var SEM_JOAO = ["jose", "marco"];

  // cat: cabelo | barba | combo | tratamento | estetica | especial
  var SERVICOS = [
    { id: "corte", nome: "Corte", preco: 50, cat: "cabelo", prof: TODOS },
    { id: "corte-barba", nome: "Corte e barba", preco: 95, cat: "combo", prof: TODOS, popular: true },
    { id: "corte-barba-sobrancelha", nome: "Corte, barba e sobrancelha", preco: 120, cat: "combo", prof: TODOS },
    { id: "corte-sobrancelha", nome: "Corte e sobrancelha", preco: 75, cat: "combo", prof: TODOS },
    { id: "barba", nome: "Barba", preco: 45, cat: "barba", prof: TODOS },
    { id: "barba-sobrancelha", nome: "Barba e sobrancelha", preco: 70, cat: "combo", prof: TODOS },
    { id: "corte-infantil", nome: "Corte infantil (0 a 5 anos)", preco: 60, cat: "cabelo", prof: SEM_JOAO },
    { id: "pezinho", nome: "Linha de perfil (pezinho)", preco: 25, cat: "cabelo", prof: TODOS },
    { id: "sobrancelha", nome: "Sobrancelha", preco: 25, cat: "estetica", prof: TODOS },
    { id: "barboterapia", nome: "Barboterapia", preco: 60, cat: "barba", prof: TODOS },
    { id: "barboterapia-ozonio", nome: "Barboterapia com ozônio", preco: 65, cat: "barba", prof: TODOS },
    { id: "pigmentacao-barba", nome: "Pigmentação de barba", preco: 35, cat: "barba", prof: TODOS },
    { id: "visagismo", nome: "Visagismo", preco: 540, cat: "especial", prof: SEM_JOAO, desc: "Leitura do formato do rosto para indicar o corte e a barba que mais combinam com você." },
    { id: "reconstrucao", nome: "Reconstrução de fios", preco: 260, aPartir: true, cat: "tratamento", prof: SEM_JOAO },
    { id: "botox", nome: "Botox capilar", preco: 75, cat: "tratamento", prof: TODOS },
    { id: "progressiva", nome: "Progressiva", preco: 90, aPartir: true, cat: "tratamento", prof: TODOS },
    { id: "relaxamento", nome: "Relaxamento", preco: 55, cat: "tratamento", prof: TODOS },
    { id: "luminous", nome: "Luminous ozônio", preco: 25, cat: "tratamento", prof: TODOS },
    { id: "tintura", nome: "Tintura", preco: 45, cat: "cor", prof: TODOS },
    { id: "luzes", nome: "Luzes", preco: 140, aPartir: true, cat: "cor", prof: TODOS },
    { id: "platinado", nome: "Platinado", preco: 180, aPartir: true, cat: "cor", prof: TODOS },
    { id: "limpeza-pele-express", nome: "Limpeza de pele express", preco: 30, cat: "estetica", prof: TODOS },
    { id: "limpeza-pele", nome: "Limpeza de pele", preco: 157.99, cat: "estetica", prof: SEM_JOAO },
    { id: "depilacao", nome: "Depilação nasal e orelha", preco: 30, cat: "estetica", prof: TODOS },
    { id: "noivo", nome: "Dia do Noivo", preco: null, cat: "especial", prof: TODOS, dur: 210, desc: "Pacote completo, cerca de 3h30 em sala privada, sem interrupções." }
  ];
  var CATEGORIAS = [
    { id: "combo", nome: "Combos" }, { id: "cabelo", nome: "Cabelo" }, { id: "barba", nome: "Barba" },
    { id: "especial", nome: "Especiais" }, { id: "tratamento", nome: "Tratamentos" }, { id: "cor", nome: "Cor" },
    { id: "estetica", nome: "Estética" }
  ];

  var DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  var DIAS_CURTO = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function minutos(hhmm) { var p = hhmm.split(":"); return (+p[0]) * 60 + (+p[1]); }
  function hhmm(min) { return pad(Math.floor(min / 60)) + ":" + pad(min % 60); }
  function isoDia(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function dataDe(iso, hora) {
    var p = iso.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    if (hora) { var m = minutos(hora); d.setHours(Math.floor(m / 60), m % 60, 0, 0); }
    return d;
  }
  function achar(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i]; return null; }
  function servico(id) { return achar(SERVICOS, id); }
  function profissional(id) { return achar(PROFISSIONAIS, id); }
  function duracao(id) { var s = servico(id); return (s && s.dur) || PASSO_MIN; }
  function servicosDe(profId) { return SERVICOS.filter(function (s) { return !profId || s.prof.indexOf(profId) >= 0; }); }

  function preco(s) {
    if (!s || s.preco == null) return "valor sob consulta";
    var v = s.preco.toFixed(2).replace(".", ",").replace(",00", "");
    return (s.aPartir ? "a partir de " : "") + "R$ " + v;
  }

  function diaLongo(iso) { var d = dataDe(iso); return DIAS[d.getDay()] + ", " + d.getDate() + " de " + MESES[d.getMonth()]; }
  function diaCurto(iso) { var d = dataDe(iso); return DIAS_CURTO[d.getDay()] + ", " + pad(d.getDate()) + "/" + pad(d.getMonth() + 1); }

  // ---- armazenamento ----
  function ler() {
    try { var v = JSON.parse(localStorage.getItem(CHAVE) || "[]"); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function gravar(lista) {
    lista.sort(function (a, b) { return (a.data + a.hora).localeCompare(b.data + b.hora); });
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch (e) {}
    return lista;
  }
  function adicionar(ag) {
    var lista = ler();
    for (var i = 0; i < lista.length; i++) if (lista[i].id === ag.id) return { lista: lista, novo: false };
    lista.push(ag);
    return { lista: gravar(lista), novo: true };
  }
  function atualizar(id, campos) {
    var lista = ler();
    lista.forEach(function (a) { if (a.id === id) for (var k in campos) a[k] = campos[k]; });
    return gravar(lista);
  }
  function remover(id) { return gravar(ler().filter(function (a) { return a.id !== id; })); }
  function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // ---- horários livres (por profissional) ----
  function aberto(d) { return !!HORARIO[d.getDay()]; }

  function horariosDoDia(iso, servicoId, profId) {
    var d = dataDe(iso);
    var h = HORARIO[d.getDay()];
    if (!h) return [];
    var dur = duracao(servicoId);
    var ini = minutos(h[0]), fim = minutos(h[1]);
    var agora = new Date();
    var limiteHoje = agora.getHours() * 60 + agora.getMinutes() + 60; // antecedência mínima de 1h
    var hoje = iso === isoDia(agora);
    var ocupados = ler().filter(function (a) { return a.data === iso && a.status !== "cancelado" && (!profId || a.profId === profId); });
    var out = [];
    for (var m = ini; m + dur <= fim; m += PASSO_MIN) {
      var livre = true;
      if (hoje && m < limiteHoje) livre = false;
      for (var i = 0; i < ocupados.length && livre; i++) {
        var oi = minutos(ocupados[i].hora), od = duracao(ocupados[i].servicoId);
        if (m < oi + od && oi < m + dur) livre = false;
      }
      out.push({ hora: hhmm(m), livre: livre });
    }
    return out;
  }

  // ---- telefone ----
  function digitos(s) { return (s || "").replace(/\D/g, ""); }
  function telNormal(s) { var d = digitos(s); if (d.length === 10 || d.length === 11) d = "55" + d; return d; }
  function telValido(s) { return /^55\d{10,11}$/.test(telNormal(s)); }
  function telBonito(s) {
    var d = telNormal(s).replace(/^55/, "");
    if (d.length === 11) return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
    if (d.length === 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return s;
  }
  function mascara(input) {
    var d = digitos(input.value).slice(0, 11), v = d;
    if (d.length > 2) v = "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length > 7) v = "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
    input.value = v;
  }

  // ---- links ----
  function baseUrl() { return w.location.origin + w.location.pathname.replace(/[^\/]*$/, ""); }
  function linkAgenda(ag) {
    var q = new URLSearchParams({ id: ag.id, p: ag.profId, s: ag.servicoId, d: ag.data, h: ag.hora, n: ag.nome, t: ag.tel });
    if (ag.obs) q.set("o", ag.obs);
    return baseUrl() + "agenda.html?profissional=" + ag.profId + "#" + q.toString();
  }
  function lerLink(hash) {
    var q = new URLSearchParams((hash || "").replace(/^#/, ""));
    var s = servico(q.get("s")), p = profissional(q.get("p"));
    if (!s || !p || !/^\d{4}-\d{2}-\d{2}$/.test(q.get("d") || "") || !/^\d{2}:\d{2}$/.test(q.get("h") || "")) return null;
    return {
      id: (q.get("id") || novoId()).slice(0, 20), profId: p.id, profissional: p.nome, servicoId: s.id, servico: s.nome,
      data: q.get("d"), hora: q.get("h"), nome: (q.get("n") || "").slice(0, 60), tel: digitos(q.get("t")).slice(0, 13),
      obs: (q.get("o") || "").slice(0, 200), status: "confirmado", origem: "whatsapp", criadoEm: new Date().toISOString()
    };
  }

  function mensagemBarbeiro(ag) {
    var s = servico(ag.servicoId);
    var t = "Olá! Acabei de agendar pelo site.\n\n";
    t += "Profissional: " + ag.profissional + "\n";
    t += "Serviço: " + ag.servico + " (" + preco(s) + ")\n";
    t += "Dia: " + diaLongo(ag.data) + "\n";
    t += "Horário: " + ag.hora + "\n";
    t += "Nome: " + ag.nome + "\n";
    t += "WhatsApp: " + telBonito(ag.tel) + "\n";
    if (ag.obs) t += "Observação: " + ag.obs + "\n";
    t += "\nPara colocar na agenda do " + ag.profissional + ": " + linkAgenda(ag);
    return t;
  }
  function linkWhats(numero, texto) { return "https://wa.me/" + numero + (texto ? "?text=" + encodeURIComponent(texto) : ""); }

  // ---- lembrete de calendário (.ics com alarmes de 1 dia e 1 hora) ----
  function icsData(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" + pad(d.getHours()) + pad(d.getMinutes()) + "00"; }
  function limpo(s) { return String(s || "").replace(/[,;\n]/g, " "); }
  function ics(ag, paraBarbeiro) {
    var ini = dataDe(ag.data, ag.hora);
    var fim = new Date(ini.getTime() + duracao(ag.servicoId) * 60000);
    var titulo = paraBarbeiro ? ag.servico + " · " + ag.nome : ag.servico + " com " + ag.profissional + " · Dom Marco";
    var desc = paraBarbeiro ? "Cliente: " + ag.nome + " · WhatsApp " + telBonito(ag.tel) + (ag.obs ? " · " + ag.obs : "")
                            : "R. Papa João Paulo II 327 · Jardim Santa Izabel · Hortolândia/SP · WhatsApp (19) 99982-2364";
    return [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Dom Marco//Agenda//PT", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT", "UID:" + ag.id + "@dommarco", "DTSTAMP:" + icsData(new Date()),
      "DTSTART:" + icsData(ini), "DTEND:" + icsData(fim), "SUMMARY:" + limpo(titulo), "DESCRIPTION:" + limpo(desc),
      "LOCATION:R. Papa João Paulo II 327 - Jardim Santa Izabel - Hortolândia/SP",
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Amanhã: " + limpo(titulo), "END:VALARM",
      "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:Em 1 hora: " + limpo(titulo), "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
  }
  function baixarIcs(ag, paraBarbeiro) {
    var blob = new Blob([ics(ag, paraBarbeiro)], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "dom-marco-" + ag.data + "-" + ag.hora.replace(":", "h") + ".ics";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  w.DMAgenda = {
    BARBEARIA_WHATS: BARBEARIA_WHATS, SERVICOS: SERVICOS, CATEGORIAS: CATEGORIAS, PROFISSIONAIS: PROFISSIONAIS,
    HORARIO: HORARIO, DIAS_CURTO: DIAS_CURTO, MESES: MESES,
    servico: servico, profissional: profissional, servicosDe: servicosDe, preco: preco, duracao: duracao,
    isoDia: isoDia, dataDe: dataDe, diaLongo: diaLongo, diaCurto: diaCurto, aberto: aberto,
    horariosDoDia: horariosDoDia, ler: ler, adicionar: adicionar, atualizar: atualizar, remover: remover, novoId: novoId,
    telValido: telValido, telNormal: telNormal, telBonito: telBonito, mascara: mascara,
    linkAgenda: linkAgenda, lerLink: lerLink, mensagemBarbeiro: mensagemBarbeiro, linkWhats: linkWhats,
    baixarIcs: baixarIcs, minutos: minutos, pad: pad
  };
}(window));
