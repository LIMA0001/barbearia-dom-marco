/* Dom Marco — tabela de serviços e valores na home (dados de dm-agenda-core.js). */
(function () {
  "use strict";
  var A = window.DMAgenda, el = document.getElementById("dmTabela");
  if (!A || !el) return;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  el.innerHTML = A.CATEGORIAS.map(function (c) {
    var itens = A.SERVICOS.filter(function (s) { return s.cat === c.id; });
    if (!itens.length) return "";
    return '<div class="dm-price-col"><h3>' + esc(c.nome) + "</h3><ul>" + itens.map(function (s) {
      var so = s.prof.length < A.PROFISSIONAIS.length ? '<small>com ' + s.prof.map(function (id) { return A.profissional(id).nome; }).join(" e ") + "</small>" : "";
      return '<li><a href="agendar.html?servico=' + s.id + '"><span class="dm-pn">' + esc(s.nome) + so + '</span><span class="dm-pd"></span><span class="dm-pv">' + esc(A.preco(s)).replace("a partir de ", '<em>a partir de</em> ') + "</span></a></li>";
    }).join("") + "</ul></div>";
  }).join("");
}());
