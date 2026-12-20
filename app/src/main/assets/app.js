(function () {
  'use strict';
  var BASE = 20804; // 2026-12-17 = DRE. Rodízio: DRE, DVA, DFC, DMPL
  var S = {};
  try { S = JSON.parse(localStorage.getItem('rn1') || '{}') || {}; } catch (e) { S = {}; }
  S.dias = S.dias || {}; S.quiz = S.quiz || {}; S.erros = S.erros || [];
  S.lem = S.lem || { on: true, h: 19, m: 0 };
  function sv() { try { localStorage.setItem('rn1', JSON.stringify(S)); } catch (e) {} }

  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function hojeStr() {
    try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); }
    catch (e) { var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  }
  function dnum(s) { var a = s.split('-'); return Math.round(Date.UTC(+a[0], +a[1] - 1, +a[2]) / 864e5); }
  function addD(s, n) { var t = new Date((dnum(s) + n) * 864e5); return t.getUTCFullYear() + '-' + p2(t.getUTCMonth() + 1) + '-' + p2(t.getUTCDate()); }
  function demoDe(s) { return ORDEM[(((dnum(s) - BASE) % 4) + 4) % 4]; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function fmt(n) {
    if (n === null || n === undefined) return '—';
    var s = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return n < 0 ? '(' + s + ')' : s;
  }
  function $(id) { return document.getElementById(id); }

  var HOJE = hojeStr(), DODIA = demoDe(HOJE);
  var tela = 'hoje', demo = DODIA, sec = 'esquema', nivel = 2, qz = null; // abre sempre tudo oculto

  function streak() {
    var d = (S.dias[HOJE] && S.dias[HOJE].length) ? HOJE : addD(HOJE, -1), n = 0;
    while (S.dias[d] && S.dias[d].length) { n++; d = addD(d, -1); }
    return n;
  }
  function feitoHoje() { return !!(S.dias[HOJE] && S.dias[HOJE].indexOf(DODIA) >= 0); }
  function marcar(d) {
    S.dias[HOJE] = S.dias[HOJE] || [];
    if (S.dias[HOJE].indexOf(d) < 0) S.dias[HOJE].push(d);
    sv();
  }
  function agendar() {
    try { if (window.Android) window.Android.agendar(!!S.lem.on, S.lem.h, S.lem.m); } catch (e) {}
  }

  // ---------- HOJE ----------
  function vHoje() {
    var d = DEMOS[DODIA], prox = demoDe(addD(HOJE, 1)), st = streak(), ne = S.erros.length;
    var ext = '';
    try { ext = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }); } catch (e) {}
    ext = ext.charAt(0).toUpperCase() + ext.slice(1);
    var h = '<div class="topo"><div><div class="data">' + esc(ext) + '</div><h1>Revisão da Noite</h1></div>' +
      '<div class="chip' + (st ? ' on' : '') + '">' + st + (st === 1 ? ' dia' : ' dias') + '</div></div>';
    h += '<section class="hero"><div class="peq">Hoje é dia de</div><div class="grande">' + d.nome + '</div><div class="sub">' + esc(d.sub) + '</div>' +
      '<div class="btns"><button class="pri" data-a="estudar" data-d="' + DODIA + '">Revisar o esquema</button>' +
      '<button data-a="quizde" data-d="' + DODIA + '">Fazer o quiz</button></div>' +
      '<button class="conc' + (feitoHoje() ? ' ok' : '') + '" data-a="concluir">' + (feitoHoje() ? '✓ Revisão de hoje concluída' : 'Marcar revisão de hoje como concluída') + '</button></section>';
    h += '<section><h2>Amanhã</h2><div class="sub">' + prox + ' — ' + esc(DEMOS[prox].sub) + '</div></section>';
    if (ne) h += '<section><h2>Para rever</h2><div class="sub">' + ne + (ne === 1 ? ' questão errada espera' : ' questões erradas esperam') + ' por você.</div>' +
      '<div class="btns"><button data-a="quizde" data-d="erros">Refazer os erros</button></div></section>';
    h += '<section><h2>As quatro, em ordem</h2><div class="pills">' + ORDEM.map(function (k) {
      return '<button class="pill' + (k === DODIA ? ' on' : '') + '" data-a="estudar" data-d="' + k + '">' + k + '</button>';
    }).join('') + '</div><div class="sub">DRE, DVA, DFC e DMPL usam a mesma empresa e os números fecham entre elas. Veja “Ligações”.</div></section>';
    return h;
  }

  // ---------- ESTUDAR ----------
  function linhas(d) {
    return d.linhas.map(function (l) {
      return '<div class="l k' + l.k + '" data-a="rev"><span class="n">' + esc(l.n) + '</span>' +
        (l.v !== null && l.v !== undefined ? '<span class="v' + (l.v < 0 ? ' neg' : '') + '">' + fmt(l.v) + '</span>' : '') +
        (l.x ? '<small>' + esc(l.x) + '</small>' : '') + '</div>';
    }).join('');
  }
  function tabela(d) {
    var h = '<div class="grid"><table><tr><th data-a="rev"></th>' + d.cols.map(function (c) { return '<th data-a="rev">' + esc(c) + '</th>'; }).join('') + '</tr>';
    d.rows.forEach(function (r, i) {
      var ult = i === d.rows.length - 1;
      h += '<tr class="' + (ult || i === 0 ? 'tt' : '') + '"><td class="rl" data-a="rev"><b>' + esc(r[0]) + '</b></td>' +
        r.slice(1).map(function (c) { return '<td data-a="rev" class="' + (c < 0 ? 'neg' : '') + '">' + (c === null ? '' : fmt(c)) + '</td>'; }).join('') + '</tr>';
    });
    return h + '</table></div><div class="sub" style="margin-top:10px">' + esc(d.tnota) + '</div>';
  }
  function vEstudar() {
    var d = DEMOS[demo];
    var h = '<div class="topo"><h1>Estudar</h1></div><div class="pills">' + ORDEM.map(function (k) {
      return '<button class="pill' + (k === demo ? ' on' : '') + '" data-a="estudar" data-d="' + k + '">' + k + (k === DODIA ? '<i> hoje</i>' : '') + '</button>';
    }).join('') + '</div>';
    h += '<div class="pills sec">' + [['esquema', 'Esquema'], ['formulas', 'Fórmulas'], ['bizus', 'Bizus'], ['lig', 'Ligações']].map(function (s) {
      return '<button class="pill' + (s[0] === sec ? ' on' : '') + '" data-a="sec" data-d="' + s[0] + '">' + s[1] + '</button>';
    }).join('') + '</div>';
    var opc = sec === 'esquema' ? [['Ler tudo', 0], ['Valores ocultos', 1], ['Tudo oculto', 2]] : [['Ler tudo', 0], ['Tudo oculto', 2]];
    h += '<div class="niveis">' + opc.map(function (o) {
      return '<button class="pill' + (o[1] === nivel ? ' on' : '') + '" data-a="nivel" data-d="' + o[1] + '">' + o[0] + '</button>';
    }).join('') + '</div>';
    if (sec === 'esquema') {
      h += '<section class="esq n' + nivel + '"><h2>' + d.nome + '</h2><div class="sub">' + esc(d.sub) + '</div>' +
        '<div class="caso"><b>' + esc(CASO.nome) + '</b> ' + esc(CASO.nota) + '</div>' + (d.tabela ? tabela(d) : linhas(d)) + '</section>';
    } else if (sec === 'formulas') {
      h += '<section class="n' + nivel + '"><h2>Fórmulas · ' + d.nome + '</h2>' + d.formulas.map(function (f) { return '<div class="bizu" data-a="rev">' + esc(f) + '</div>'; }).join('') + '</section>';
    } else if (sec === 'bizus') {
      h += '<section class="n' + nivel + '"><h2>Bizus · ' + d.nome + '</h2>' + d.bizu.map(function (b) { return '<div class="bizu" data-a="rev">' + b + '</div>'; }).join('') + '</section>';
    } else {
      h += '<section class="n' + nivel + '"><h2>Como as quatro se ligam</h2><div class="sub">Valores da ' + esc(CASO.nome) + '</div>' +
        LIGACOES.map(function (l) { return '<div class="lig" data-a="rev"><b>' + esc(l[0]) + '</b><span>' + esc(l[1]) + '</span></div>'; }).join('') + '</section>';
    }
    if (nivel) h += '<div class="dica">Tente lembrar antes de tocar. Toque num item para revelar.</div>';
    return h;
  }

  // ---------- QUIZ ----------
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function iniciarQuiz(tipo) {
    var l;
    if (tipo === 'misto') l = shuffle(QUIZ).slice(0, 10);
    else if (tipo === 'erros') l = shuffle(QUIZ.filter(function (q) { return S.erros.indexOf(q.id) >= 0; }));
    else l = shuffle(QUIZ.filter(function (q) { return q.d === tipo; }));
    qz = { tipo: tipo, lista: l, i: 0, ok: 0, resp: null };
  }
  function vQuiz() {
    var h = '<div class="topo"><h1>Quiz</h1></div>';
    if (!qz) {
      h += '<section><h2>Certo ou Errado</h2><div class="sub">Oito afirmações por demonstração, no estilo da prova. Os erros ficam guardados para você refazer.</div><div class="pills">' +
        ORDEM.map(function (k) { return '<button class="pill' + (k === DODIA ? ' on' : '') + '" data-a="quizde" data-d="' + k + '">' + k + '</button>'; }).join('') +
        '<button class="pill" data-a="quizde" data-d="misto">Misto (10)</button>' +
        (S.erros.length ? '<button class="pill" data-a="quizde" data-d="erros">Erros (' + S.erros.length + ')</button>' : '') + '</div></section>';
      return h;
    }
    if (!qz.lista.length) return h + '<section><h2>Sem questões</h2><div class="sub">Nada por aqui.</div><div class="btns"><button data-a="sairquiz">Voltar</button></div></section>';
    if (qz.i >= qz.lista.length) {
      var n = qz.lista.length, pc = Math.round(100 * qz.ok / n);
      return h + '<section class="hero"><div class="peq">Resultado</div><div class="grande">' + qz.ok + ' / ' + n + '</div><div class="sub">' + pc + '% de acerto</div>' +
        '<div class="btns"><button class="pri" data-a="quizde" data-d="' + qz.tipo + '">Refazer</button><button data-a="sairquiz">Outro quiz</button></div></section>';
    }
    var q = qz.lista[qz.i];
    h += '<div class="prog"><div style="width:' + Math.round(100 * qz.i / qz.lista.length) + '%"></div></div>' +
      '<section class="q"><div class="peq">' + q.d + ' · ' + (qz.i + 1) + ' de ' + qz.lista.length + '</div><p class="qt">' + esc(q.t) + '</p>';
    if (qz.resp === null) {
      h += '<div class="ce"><button class="c" data-a="resp" data-d="1">CERTO</button><button class="e" data-a="resp" data-d="0">ERRADO</button></div>';
    } else {
      var acertou = (qz.resp === q.r);
      h += '<div class="fb ' + (acertou ? 'sim' : 'nao') + '"><b>' + (acertou ? 'Acertou.' : 'Errou.') + '</b> O item está ' + (q.r ? 'CERTO' : 'ERRADO') + '.<br>' + esc(q.e) + '</div>' +
        '<div class="btns"><button class="pri" data-a="prox">' + (qz.i + 1 >= qz.lista.length ? 'Ver resultado' : 'Próxima') + '</button></div>';
    }
    return h + '</section>';
  }

  // ---------- PROGRESSO ----------
  function vProg() {
    var st = streak(), tot = Object.keys(S.dias).filter(function (k) { return S.dias[k].length; }).length;
    var h = '<div class="topo"><h1>Progresso</h1></div><section><div class="nums"><div><b>' + st + '</b><span>dias seguidos</span></div><div><b>' + tot + '</b><span>dias revisados</span></div><div><b>' + S.erros.length + '</b><span>erros a rever</span></div></div>';
    h += '<div class="dots">';
    for (var i = 13; i >= 0; i--) {
      var d = addD(HOJE, -i), f = S.dias[d] && S.dias[d].length;
      h += '<div class="dot' + (f ? ' on' : '') + (i === 0 ? ' hj' : '') + '" title="' + d + '"><span>' + d.slice(8) + '</span></div>';
    }
    h += '</div></section><section><h2>Acertos no quiz</h2>';
    ORDEM.forEach(function (k) {
      var qs = QUIZ.filter(function (q) { return q.d === k; }), ok = 0, no = 0;
      qs.forEach(function (q) { var r = S.quiz[q.id]; if (r) { ok += r.ok; no += r.no; } });
      var pc = ok + no ? Math.round(100 * ok / (ok + no)) : 0;
      h += '<div class="barra"><span>' + k + '</span><div><i style="width:' + pc + '%"></i></div><em>' + (ok + no ? pc + '%' : '—') + '</em></div>';
    });
    h += '</section><section><h2>Lembrete diário</h2><div class="sub">Uma notificação por dia para você revisar antes de dormir.</div>' +
      '<div class="lem"><label class="sw"><input type="checkbox" id="lemon"' + (S.lem.on ? ' checked' : '') + '><span></span></label>' +
      '<input type="time" id="hora" value="' + p2(S.lem.h) + ':' + p2(S.lem.m) + '"></div>' +
      '<div class="btns"><button data-a="testar">Testar notificação</button></div></section>' +
      '<section><div class="btns"><button class="perigo" data-a="zerar">Zerar progresso</button></div></section>';
    return h;
  }

  function render() {
    var v = tela === 'hoje' ? vHoje() : tela === 'estudar' ? vEstudar() : tela === 'quiz' ? vQuiz() : vProg();
    $('main').innerHTML = v;
    $('main').scrollTop = 0;
    var bs = document.querySelectorAll('nav button');
    for (var i = 0; i < bs.length; i++) bs[i].className = bs[i].getAttribute('data-t') === tela ? 'on' : '';
  }

  function ir(t) { tela = t; if (t !== 'quiz') qz = null; render(); }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a],[data-t]');
    if (!el) return;
    if (el.hasAttribute('data-t')) { ir(el.getAttribute('data-t')); return; }
    var a = el.getAttribute('data-a'), d = el.getAttribute('data-d');
    if (a === 'rev') { if (nivel) el.classList.toggle('show'); return; }
    if (a === 'estudar') { demo = d; sec = 'esquema'; nivel = 2; tela = 'estudar'; qz = null; render(); }
    else if (a === 'sec') { sec = d; render(); }
    else if (a === 'nivel') { nivel = +d; render(); }
    else if (a === 'quizde') { iniciarQuiz(d); tela = 'quiz'; render(); }
    else if (a === 'sairquiz') { qz = null; render(); }
    else if (a === 'resp') {
      var q = qz.lista[qz.i], resp = d === '1', ok = (resp === q.r);
      qz.resp = resp; if (ok) qz.ok++;
      var r = S.quiz[q.id] = S.quiz[q.id] || { ok: 0, no: 0 };
      if (ok) { r.ok++; S.erros = S.erros.filter(function (x) { return x !== q.id; }); }
      else { r.no++; if (S.erros.indexOf(q.id) < 0) S.erros.push(q.id); }
      sv(); render();
    }
    else if (a === 'prox') {
      qz.i++; qz.resp = null;
      if (qz.i >= qz.lista.length && qz.tipo === DODIA) marcar(DODIA);
      render();
    }
    else if (a === 'concluir') { if (feitoHoje()) { S.dias[HOJE] = S.dias[HOJE].filter(function (x) { return x !== DODIA; }); sv(); } else marcar(DODIA); render(); }
    else if (a === 'testar') { try { if (window.Android) window.Android.testar(); } catch (err) {} }
    else if (a === 'zerar') {
      if (el.getAttribute('data-c') === '1') { S.dias = {}; S.quiz = {}; S.erros = []; sv(); render(); }
      else { el.setAttribute('data-c', '1'); el.textContent = 'Toque de novo para confirmar'; }
    }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'lemon') { S.lem.on = e.target.checked; sv(); agendar(); }
    if (e.target.id === 'hora' && e.target.value) {
      var p = e.target.value.split(':'); S.lem.h = +p[0]; S.lem.m = +p[1]; sv(); agendar();
    }
  });

  // Botão voltar do Android: devolve true se tratou
  window.__voltar = function () {
    if (tela === 'quiz' && qz) { qz = null; render(); return true; }
    if (tela !== 'hoje') { ir('hoje'); return true; }
    return false;
  };

  render();
  agendar();
})();
