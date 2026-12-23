(function () {
  'use strict';
  var BASE = 20804; // 2026-12-17 = DRE. Rodízio: DRE, DVA, DFC, DMPL
  var INT = [0, 1, 3, 7, 15, 30]; // dias até a próxima revisão, por caixa
  var TODAS = ORDEM.concat(COMPL);

  var S = {};
  try { S = JSON.parse(localStorage.getItem('rn1') || '{}') || {}; } catch (e) { S = {}; }
  S.dias = S.dias || {}; S.quiz = S.quiz || {}; S.srs = S.srs || {}; S.fav = S.fav || []; S.mont = S.mont || {};
  S.lem = S.lem || { on: true, h: 19, m: 0 };
  function sv() { try { localStorage.setItem('rn1', JSON.stringify(S)); } catch (e) {} }

  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function hojeStr() {
    try { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); }
    catch (e) { var d = new Date(); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  }
  function dnum(s) { var a = s.split('-'); return Math.round(Date.UTC(+a[0], +a[1] - 1, +a[2]) / 864e5); }
  function addD(s, n) { var t = new Date((dnum(s) + n) * 864e5); return t.getUTCFullYear() + '-' + p2(t.getUTCMonth() + 1) + '-' + p2(t.getUTCDate()); }
  function demoDe(s) { return ORDEM[(((dnum(s) - BASE) % ORDEM.length) + ORDEM.length) % ORDEM.length]; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function plain(h) { return String(h).replace(/<[^>]+>/g, ''); }
  function norm(s) { s = plain(s).toLowerCase(); return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
  function fmt(n) {
    if (n === null || n === undefined) return '—';
    var s = Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return n < 0 ? '(' + s + ')' : s;
  }
  function $(id) { return document.getElementById(id); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function rot(k) { return DEMOS[k].rot || k; }

  var HOJE = hojeStr(), DODIA = demoDe(HOJE);

  // migração da versão anterior (lista de erros -> caixas de repetição espaçada)
  if (S.erros) {
    Object.keys(S.quiz).forEach(function (id) {
      if (!S.srs[id]) S.srs[id] = S.erros.indexOf(id) >= 0 ? { b: 0, d: HOJE } : { b: 1, d: addD(HOJE, 1) };
    });
    delete S.erros; sv();
  }

  var tela = 'inicio', demo = DODIA, sec = 'esquema', nivel = 2, qz = null, mt = null;
  var qbusca = '', bizFiltro = 'demo', destaque = null, msg = '';

  function streak() {
    var d = (S.dias[HOJE] && S.dias[HOJE].length) ? HOJE : addD(HOJE, -1), n = 0;
    while (S.dias[d] && S.dias[d].length) { n++; d = addD(d, -1); }
    return n;
  }
  function feitoHoje() { return !!(S.dias[HOJE] && S.dias[HOJE].indexOf(DODIA) >= 0); }
  function marcar(d) { S.dias[HOJE] = S.dias[HOJE] || []; if (S.dias[HOJE].indexOf(d) < 0) S.dias[HOJE].push(d); sv(); }

  // ---------- repetição espaçada ----------
  function devidas() { return QUIZ.filter(function (q) { return S.srs[q.id] && S.srs[q.id].d <= HOJE; }); }
  function novas() { return QUIZ.filter(function (q) { return !S.srs[q.id]; }); }
  function rank(q) { return q.d === DODIA ? 0 : ORDEM.indexOf(q.d) >= 0 ? 1 : 2; }
  function listaSRS() {
    var dev = shuffle(devidas()).slice(0, 10), falta = 10 - dev.length;
    if (falta > 0) {
      var nv = shuffle(novas()).sort(function (a, b) { return rank(a) - rank(b); }).slice(0, falta);
      dev = dev.concat(nv);
    }
    return dev;
  }
  function srsAtualiza(id, ok) {
    var r = S.srs[id] || { b: 0, d: HOJE };
    if (ok) { r.b = Math.min(r.b + 1, 5); r.d = addD(HOJE, INT[r.b]); } else { r.b = 0; r.d = HOJE; }
    S.srs[id] = r;
  }

  // ---------- bizus ----------
  function bizuDe(date) {
    var dn = demoDe(date), lst = BIZUS[dn], i = Math.floor((dnum(date) - BASE) / 4);
    i = ((i % lst.length) + lst.length) % lst.length;
    return { k: dn + ':' + i, it: lst[i], dn: dn };
  }
  function enviarBizus() {
    try {
      if (!window.Android || !window.Android.salvarBizus) return;
      var arr = [];
      for (var i = 0; i < 30; i++) {
        var d = addD(HOJE, i), x = bizuDe(d), t = plain(x.it.b);
        if (x.it.p) t += ' Por quê: ' + plain(x.it.p);
        arr.push({ d: d, k: x.k, n: x.dn, t: t.slice(0, 420) });
      }
      window.Android.salvarBizus(JSON.stringify(arr));
    } catch (e) {}
  }
  function agendar() {
    try { if (window.Android) window.Android.agendar(!!S.lem.on, S.lem.h, S.lem.m); } catch (e) {}
    enviarBizus();
  }
  var ROT = [['p', 'Por quê'], ['g', 'Pegadinha'], ['f', 'Base']];
  function bizCard(k, it, tag, show) {
    var fav = S.fav.indexOf(k) >= 0, det = '';
    ROT.forEach(function (r) { if (it[r[0]]) det += '<div class="det ' + r[0] + '"><i>' + r[1] + '</i> ' + esc(it[r[0]]) + '</div>'; });
    return '<div class="bizu' + (show ? ' show hl' : '') + '" id="bz_' + k.replace(':', '_') + '" data-a="rev">' +
      '<button class="star' + (fav ? ' on' : '') + '" data-a="fav" data-d="' + k + '">' + (fav ? '★' : '☆') + '</button>' +
      (tag ? '<span class="tag">' + esc(tag) + '</span>' : '') + '<div class="bt">' + it.b + '</div>' + det + '</div>';
  }
  function listaBizus() {
    var q = norm(qbusca.trim()), out = [], vazio = '';
    if (q) {
      TODAS.forEach(function (dn) {
        BIZUS[dn].forEach(function (it, i) {
          var tx = norm(it.b + ' ' + (it.p || '') + ' ' + (it.e || '') + ' ' + (it.g || '') + ' ' + (it.f || ''));
          if (tx.indexOf(q) >= 0) out.push(bizCard(dn + ':' + i, it, rot(dn), true));
        });
      });
      vazio = 'Nenhum bizu com esse termo.';
    } else if (bizFiltro === 'fav') {
      S.fav.forEach(function (k) { var p = k.split(':'), it = BIZUS[p[0]] && BIZUS[p[0]][+p[1]]; if (it) out.push(bizCard(k, it, rot(p[0]), false)); });
      vazio = 'Nenhum favorito ainda. Toque na estrela de um bizu.';
    } else {
      var lst = BIZUS[demo], ord = lst.map(function (_, i) { return i; });
      if (destaque && destaque.indexOf(demo + ':') === 0) { var di = +destaque.split(':')[1]; ord = [di].concat(ord.filter(function (i) { return i !== di; })); }
      ord.forEach(function (i) { var k = demo + ':' + i; out.push(bizCard(k, lst[i], '', destaque === k)); });
    }
    return out.length ? out.join('') : '<div class="sub">' + vazio + '</div>';
  }


  // ---------- INÍCIO e ERRADAS DO DIA ----------
  var ER = null, erNivel = 2, erEstado = '';
  try { ER = JSON.parse(localStorage.getItem('rn_er') || 'null'); } catch (e) {}
  var ER_URL = 'https://raw.githubusercontent.com/atlasvalentim00-stack/anki-ia-/dados/erradas.json';
  function buscarErradas(forcar) {
    if (erEstado === 'carregando') return;
    erEstado = 'carregando';
    var x = new XMLHttpRequest();
    x.open('GET', ER_URL + '?t=' + Date.now(), true);
    x.timeout = 12000;
    x.onload = function () {
      try {
        var d = JSON.parse(x.responseText);
        if (d && d.itens) { ER = d; try { localStorage.setItem('rn_er', JSON.stringify(d)); } catch (e) {} erEstado = 'ok'; }
        else erEstado = 'erro';
      } catch (e) { erEstado = 'erro'; }
      if (tela === 'erradas' || tela === 'inicio') render();
    };
    x.onerror = x.ontimeout = function () { erEstado = 'erro'; if (tela === 'erradas') render(); };
    x.send();
  }
  function dataBR(iso) { var p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; }
  function vInicio() {
    var ext = '';
    try { ext = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }); } catch (e) {}
    ext = ext.charAt(0).toUpperCase() + ext.slice(1);
    var sub2 = ER ? (ER.dia === HOJE ? '20 pontos de hoje' : 'Última atualização: ' + dataBR(ER.dia)) : 'Os 20 pontos que você mais erra';
    return '<div class="topo"><div><div class="data">' + esc(ext) + '</div><h1>Revisão da Noite</h1></div></div>' +
      '<button class="bigbtn" data-a="abrir" data-d="hoje"><span class="bt1">Contabilidade</span><span class="bt2">Bizurário · DRE, DVA, DFC e DMPL · ' + DODIA + ' hoje</span></button>' +
      '<button class="bigbtn" data-a="abrir" data-d="erradas"><span class="bt1">Erradas diário</span><span class="bt2">' + esc(sub2) + '</span></button>';
  }
  function vErradas() {
    var h = '<div class="topo"><div><div class="data">Anki</div><h1>Erradas diário</h1></div><button class="chip" data-a="abrir" data-d="inicio">‹ Início</button></div>';
    if (!ER) {
      return h + '<section><div class="sub">' + (erEstado === 'carregando' ? 'Carregando...' : erEstado === 'erro' ? 'Sem conexão e sem cópia guardada. Conecte à internet e toque em Atualizar.' : 'Carregando...') + '</div>' +
        '<div class="btns"><button data-a="erupd">Atualizar</button></div></section>';
    }
    var info = 'Atualizado em ' + dataBR(ER.dia) + (ER.dia === HOJE ? '' : ' (a de hoje sai às 19h)') +
      (erEstado === 'carregando' ? ' · atualizando...' : erEstado === 'erro' ? ' · sem conexão, mostrando a última cópia' : '');
    h += '<div class="sub">' + esc(info) + '</div><div class="niveis">' +
      [['Ler tudo', 0], ['Tudo oculto', 2]].map(function (o) { return '<button class="pill' + (o[1] === erNivel ? ' on' : '') + '" data-a="ernivel" data-d="' + o[1] + '">' + o[0] + '</button>'; }).join('') +
      '<button class="pill" data-a="erupd">Atualizar</button></div>';
    h += '<section class="n' + erNivel + '"><h2>Os 20 pontos que você mais erra</h2>' + ER.itens.map(function (it, i) {
      return '<div class="bizu" data-a="rev"><div class="ermeta"><b>' + (i + 1) + '</b> ' + esc(it.m) + ' · <em>' + esc(it.t) + '</em> <span class="chip on">' + it.n + '×</span></div><div class="bt">' + esc(it.x) + '</div></div>';
    }).join('') + '</section>';
    if (erNivel) h += '<div class="dica">Tente lembrar antes de tocar. Toque num item para revelar.</div>';
    return h;
  }

  // ---------- PASSOS: cartões gerados do bizurário, repetição espaçada ao estilo Anki ----------
  var PASSOS = null, ps = null;
  S.cards = S.cards || {}; S.cn = S.cn || { d: '', n: 0 };
  var NOVOS_DIA = 15;
  function hash(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function md(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); }
  function linhasHtml(g) {
    var h = '<div class="pl">' + md(g.t) + '</div>';
    g.c.forEach(function (r) { h += '<div class="pl pi' + Math.min(r.i || 1, 3) + (r.n ? ' nota' : '') + '">' + md(r.t) + '</div>'; });
    return h;
  }

  function listaDemo(dn, aberta) {
    var L = CADERNO[dn]; if (!L) return '';
    var h = '<details class="ldemo"' + (aberta ? ' open' : '') + '><summary>Lista da ' + rot(dn) + '</summary>';
    L.forEach(function (r) {
      if (r.h) h += '<div class="ch">' + esc(r.h) + '</div>';
      else h += '<div class="pl pi' + Math.min(r.i || 0, 3) + (r.n ? ' nota' : '') + '">' + md(r.t) + '</div>';
    });
    return h + '</details>';
  }
  function gerarPassos() {
    if (PASSOS) return PASSOS;
    var out = [];
    ORDEM.forEach(function (dn) {
      var blocos = [], cur = null;
      (CADERNO[dn] || []).forEach(function (r) {
        if (r.h) { cur = { t: r.h, g: [] }; blocos.push(cur); return; }
        if (!cur) { cur = { t: rot(dn), g: [] }; blocos.push(cur); }
        if (/^▼/.test(r.t)) return;
        if (r.i || (r.n && cur.g.length)) { if (cur.g.length) cur.g[cur.g.length - 1].c.push(r); else cur.g.push({ t: r.t, n: r.n, c: [] }); }
        else cur.g.push({ t: r.t, n: r.n, c: [] });
      });
      blocos.forEach(function (b) {
        var G = b.g; if (!G.length || /^(DVA|DFC \(indireto\)|DMPL)$/.test(b.t)) return;
        var tit = rot(dn) + ' · ' + b.t;
        function add(f, q, v, chave) { out.push({ id: dn + '|' + hash(tit + chave), d: dn, tit: tit, f: f, q: q, v: v }); }
        if (/pegadinha|bizu/i.test(b.t) && G.length > 1) {
          G.forEach(function (g) {
            var pal = g.t.replace(/\*\*/g, '').split(/\s+/);
            add('<div class="pl">' + esc(pal.slice(0, 6).join(' ')) + (pal.length > 6 ? ' …' : '') + '</div>', 'Complete a pegadinha', linhasHtml(g), g.t);
          });
          return;
        }
        if (G.length >= 3) {
          for (var k = 1; k < G.length; k++) {
            var ini = Math.max(0, k - 3), f = (ini > 0 ? '<div class="pl mute">… (passos anteriores)</div>' : '');
            for (var j = ini; j < k; j++) f += '<div class="pl">' + md(G[j].t) + '</div>';
            add(f, 'Qual é o próximo passo? (' + (k + 1) + ' de ' + G.length + ')', linhasHtml(G[k]), 's' + k + G[k].t);
          }
        } else {
          var tudo = ''; G.forEach(function (g) { tudo += linhasHtml(g); });
          add('<div class="pl mute">Recite este trecho de memória</div>', 'Trecho completo', tudo, 'tudo' + G[0].t);
        }
        G.forEach(function (g) {
          var cs = g.c.filter(function (r) { return !r.n; });
          if (cs.length >= 2) add('<div class="pl">' + md(g.t) + '</div>', 'Liste os itens', g.c.map(function (r) { return '<div class="pl pi' + Math.min(r.i || 1, 3) + (r.n ? ' nota' : '') + '">' + md(r.t) + '</div>'; }).join(''), 'c' + g.t);
        });
      });
    });
    PASSOS = out; return out;
  }
  function contaPassos(dn) {
    var all = gerarPassos().filter(function (c) { return !dn || c.d === dn; }), dev = 0, nov = 0;
    all.forEach(function (c) { var x = S.cards[c.id]; if (!x) nov++; else if (x.due <= HOJE) dev++; });
    var usados = S.cn.d === HOJE ? S.cn.n : 0;
    return { dev: dev, nov: nov, novHoje: Math.max(0, Math.min(nov, NOVOS_DIA - usados)), total: all.length };
  }
  function proxIv(x, q) {
    var iv = x ? x.iv : 0, ef = x ? x.ef : 2.5, n;
    if (q === 0) return 0;
    if (q === 1) n = iv < 1 ? 1 : Math.max(iv + 1, Math.round(iv * 1.2));
    else if (q === 2) n = iv < 1 ? 1 : iv === 1 ? 3 : Math.round(iv * ef);
    else n = iv < 1 ? 4 : Math.round(iv * ef * 1.3) + 1;
    return n;
  }
  function rotuloIv(n) { return n === 0 ? 'hoje' : n === 1 ? '1 dia' : n < 30 ? n + ' dias' : Math.round(n / 30) + ' mes.'; }
  function iniciarPassos(dn) {
    var all = gerarPassos().filter(function (c) { return !dn || c.d === dn; });
    var dev = shuffle(all.filter(function (c) { return S.cards[c.id] && S.cards[c.id].due <= HOJE; }));
    var usados = S.cn.d === HOJE ? S.cn.n : 0;
    var nov = all.filter(function (c) { return !S.cards[c.id]; }).slice(0, Math.max(0, NOVOS_DIA - usados));
    ps = { dn: dn, fila: dev.concat(nov), mostrar: false, feitos: 0, esq: 0 };
  }
  function avaliar(q) {
    if (!ps || !ps.fila.length) return;
    var c = ps.fila.shift(), x = S.cards[c.id], novo = !x;
    x = x || { iv: 0, ef: 2.5, lp: 0, due: HOJE };
    if (novo) { if (S.cn.d !== HOJE) S.cn = { d: HOJE, n: 0 }; S.cn.n++; }
    var n = proxIv(x, q);
    if (q === 0) { x.lp++; x.ef = Math.max(1.3, x.ef - 0.2); x.iv = 0; x.due = HOJE; ps.fila.push(c); ps.esq++; }
    else { x.iv = n; x.due = addD(HOJE, n); if (q === 1) x.ef = Math.max(1.3, x.ef - 0.15); if (q === 3) x.ef += 0.15; ps.feitos++; }
    S.cards[c.id] = x; sv(); ps.mostrar = false;
  }
  function vPassos() {
    var h = '<div class="topo"><div><div class="data">Repetição espaçada</div><h1>Passos</h1></div></div>';
    if (!ps) {
      h += '<div class="sub">Cada passo das demonstrações vira um cartão, como no Anki. Marque o quanto você lembrou e o app agenda a próxima revisão.</div>';
      var tot = contaPassos('');
      h += '<button class="bigbtn" data-a="pstart" data-d=""><span class="bt1">Todas</span><span class="bt2">' + tot.dev + ' para rever · ' + tot.novHoje + ' novos hoje · ' + tot.total + ' cartões</span></button>';
      h += '<section><h2>Por demonstração</h2>' + ORDEM.map(function (dn) {
        var c = contaPassos(dn);
        return '<div class="pstr"><div><b>' + rot(dn) + '</b><div class="sub">' + c.dev + ' para rever · ' + c.novHoje + ' novos · ' + c.total + ' cartões</div></div><button class="pill" data-a="pstart" data-d="' + dn + '">Estudar</button></div>';
      }).join('') + '</section>';
      return h;
    }
    if (!ps.fila.length) {
      return h + '<section class="hero"><div class="peq">Sessão concluída</div><div class="grande">' + ps.feitos + '</div><div class="sub">cartões revisados' + (ps.esq ? ' · ' + ps.esq + ' esquecidos (voltaram e foram refeitos)' : '') + '</div><div class="btns"><button class="pri" data-a="pend">Voltar</button></div></section>';
    }
    var c = ps.fila[0], x = S.cards[c.id];
    h += '<div class="sub">Restam ' + ps.fila.length + ' · ' + esc(c.tit) + '</div><section class="pcard"><div class="pq">' + esc(c.q) + '</div>' + c.f;
    if (!ps.mostrar) {
      h += '</section><div class="btns"><button class="pri" data-a="pshow">Mostrar resposta</button></div>';
    } else {
      h += '<div class="psep"></div><div class="pback">' + c.v + '</div>' + listaDemo(c.d, false) + '</section><div class="pbtns">' +
        [['Esqueci', 0, 'nao'], ['Difícil', 1, ''], ['Bom', 2, ''], ['Fácil', 3, 'sim']].map(function (b) {
          return '<button class="' + b[2] + '" data-a="prate" data-d="' + b[1] + '"><b>' + b[0] + '</b><small>' + rotuloIv(proxIv(x, b[1])) + '</small></button>';
        }).join('') + '</div>';
    }
    h += '<div class="btns"><button data-a="pend">Encerrar</button></div>';
    return h;
  }

  // ---------- HOJE ----------
  function vHoje() {
    var d = DEMOS[DODIA], prox = demoDe(addD(HOJE, 1)), st = streak(), dev = devidas().length, nv = novas().length;
    var ext = '';
    try { ext = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Sao_Paulo' }); } catch (e) {}
    ext = ext.charAt(0).toUpperCase() + ext.slice(1);
    var h = '<div class="topo"><div><div class="data">' + esc(ext) + '</div><h1>Revisão da Noite</h1></div>' +
      '<div class="chip' + (st ? ' on' : '') + '">' + st + (st === 1 ? ' dia' : ' dias') + '</div></div>';
    h += '<section class="hero"><div class="peq">Hoje é dia de</div><div class="grande">' + d.nome + '</div><div class="sub">' + esc(d.sub) + '</div>' +
      '<div class="btns"><button class="pri" data-a="estudar" data-d="' + DODIA + '">Revisar</button>' +
      '<button data-a="quizde" data-d="' + DODIA + '">Fazer o quiz</button></div>' +
      '<button class="conc' + (feitoHoje() ? ' ok' : '') + '" data-a="concluir">' + (feitoHoje() ? '✓ Revisão de hoje concluída' : 'Marcar revisão de hoje como concluída') + '</button></section>';
    var bd = bizuDe(HOJE);
    h += '<section class="n2"><h2>Bizu do dia · ' + rot(bd.dn) + '</h2>' + bizCard(bd.k, bd.it, '', false) +
      '<div class="btns"><button data-a="abrirbizu" data-d="' + bd.k + '">Abrir nos bizus</button></div></section>';
    var cp = contaPassos('');
    h += QUADRO;
    h += '<section><h2>Passos do bizurário</h2><div class="sub">' + cp.dev + ' para rever · ' + cp.novHoje + ' novos hoje</div><div class="btns"><button class="pri" data-a="pstart" data-d="" data-go="1">Começar</button></div></section>';
    h += '<section><h2>Revisão espaçada</h2><div class="sub">' + (dev ? dev + (dev === 1 ? ' questão devida hoje' : ' questões devidas hoje') : 'Nenhuma questão devida hoje') +
      (nv ? ' · ' + nv + ' ainda não vistas' : '') + '.</div><div class="btns"><button data-a="quizde" data-d="srs">Começar</button></div></section>';
    h += '<section><h2>Amanhã</h2><div class="sub">' + prox + ' — ' + esc(DEMOS[prox].sub) + '</div></section>';
    h += '<section><h2>As quatro, em ordem</h2><div class="pills">' + ORDEM.map(function (k) {
      return '<button class="pill' + (k === DODIA ? ' on' : '') + '" data-a="estudar" data-d="' + k + '">' + k + '</button>';
    }).join('') + '</div><div class="sub">Revisão igual ao seu bizurário (Esquema visual). Em Estudar há também Balanço e Contas (extras).</div></section>';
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
  function tabelaContas(d) {
    return '<div class="grid"><table class="ct"><tr>' + d.cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>' +
      d.rows.map(function (r) { return '<tr data-a="rev"><td><b>' + esc(r[0]) + '</b></td><td class="c2">' + esc(r[1]) + '</td><td class="c3">' + esc(r[2]) + '</td></tr>'; }).join('') + '</table></div>';
  }

  // montar o esquema
  function gruposMontar(d) {
    if (d.tabela || d.contas) return [];
    var g = [], cur = null;
    d.linhas.forEach(function (l) { if (l.k !== 'D') { cur = { id: l.id, n: l.n.replace(/^= /, ''), c: 0 }; g.push(cur); } else if (cur) cur.c++; });
    return g.filter(function (x) { return x.c >= 3; });
  }
  function itensMontar(d, modo) {
    if (d.tabela) return d.rows.map(function (r) { return r[0]; });
    if (modo === 'estr') return d.linhas.filter(function (l) { return l.k !== 'D'; }).map(function (l) { return l.n; });
    var out = [], on = false;
    d.linhas.forEach(function (l) { if (l.id === modo) { on = true; return; } if (on) { if (l.k === 'D') out.push(l.n); else on = false; } });
    return out;
  }
  function iniciarMontar(modo) {
    var it = itensMontar(DEMOS[demo], modo);
    mt = { demo: demo, modo: modo, itens: it, pool: shuffle(it.map(function (_, i) { return i; })), pos: 0, erros: 0, flash: -1 };
  }
  function vMontar(d) {
    var gr = gruposMontar(d), h = '<section><h2>Montar o esquema</h2><div class="sub">Toque nos itens na ordem em que aparecem na demonstração.</div>';
    if (gr.length) {
      h += '<div class="niveis"><button class="pill' + (mt.modo === 'estr' ? ' on' : '') + '" data-a="mmodo" data-d="estr">Estrutura</button>' +
        gr.map(function (g) { return '<button class="pill' + (mt.modo === g.id ? ' on' : '') + '" data-a="mmodo" data-d="' + g.id + '">' + esc(g.n.length > 26 ? g.n.slice(0, 24) + '…' : g.n) + '</button>'; }).join('') + '</div>';
    }
    var n = mt.itens.length, fim = mt.pos >= n;
    h += '<div class="prog"><div style="width:' + Math.round(100 * mt.pos / n) + '%"></div></div>';
    h += '<div class="mont">' + mt.itens.slice(0, mt.pos).map(function (t, i) { return '<div class="mi ok"><b>' + (i + 1) + '</b>' + esc(t) + '</div>'; }).join('') + '</div>';
    if (!fim) {
      h += '<div class="peq" style="margin:14px 0 6px">Faltam ' + (n - mt.pos) + ' · erros: ' + mt.erros + '</div><div class="pool">' +
        mt.pool.filter(function (i) { return i >= mt.pos; }).map(function (i) { return '<button class="chipm' + (mt.flash === i ? ' err' : '') + '" data-a="mont" data-d="' + i + '">' + esc(mt.itens[i]) + '</button>'; }).join('') + '</div>';
    } else {
      var key = mt.demo + ':' + mt.modo, mel = S.mont[key];
      h += '<div class="fb ' + (mt.erros ? 'nao' : 'sim') + '" style="margin-top:12px"><b>' + (mt.erros ? 'Concluído com ' + mt.erros + (mt.erros === 1 ? ' erro.' : ' erros.') : 'Perfeito, sem erros.') + '</b>' +
        (mel !== undefined ? ' Melhor marca: ' + mel + (mel === 1 ? ' erro.' : ' erros.') : '') + '</div><div class="btns"><button class="pri" data-a="mmodo" data-d="' + mt.modo + '">Refazer</button></div>';
    }
    return h + '</section>';
  }
  // mantém os itens "pool" restantes embaralhados mas por índice: usamos pos como índice correto
  var QUADRO = '<section><h2>Quadro geral</h2><div class="sub">Lei 6.404 × CPC 26: quais demonstrações cada norma exige.</div><img class="quadro" src="quadro.jpg" alt="Lei 6.404 e CPC 26"></section>';
  function vEstudar() {
    var d = DEMOS[demo];
    var h = '<div class="topo"><h1>Estudar</h1></div><div class="pills">' + TODAS.map(function (k) {
      return '<button class="pill' + (k === demo ? ' on' : '') + '" data-a="estudar" data-d="' + k + '">' + rot(k) + (k === DODIA ? '<i> hoje</i>' : '') + '</button>';
    }).join('') + '</div>';
    var secs = [['esquema', 'Esquema'], ['formulas', 'Fórmulas'], ['bizus', 'Bizus'], ['lig', 'Ligações']];
    if (CADERNO[demo]) secs = [['caderno', 'Revisão'], ['quadro', 'Quadro'], ['bizus', 'Bizus']];
    if (!d.contas) secs.push(['montar', 'Montar']);
    if (CADERNO[demo] && sec !== 'caderno' && sec !== 'quadro' && sec !== 'bizus' && sec !== 'montar') sec = 'caderno';
    if (sec === 'montar' && d.contas) sec = 'esquema';
    h += '<div class="pills sec">' + secs.map(function (s) {
      return '<button class="pill' + (s[0] === sec ? ' on' : '') + '" data-a="sec" data-d="' + s[0] + '">' + s[1] + '</button>';
    }).join('') + '</div>';
    if (sec === 'quadro') return h + QUADRO;
    if (sec === 'montar') {
      if (!mt || mt.demo !== demo) iniciarMontar('estr');
      return h + vMontar(d);
    }
    if (sec === 'bizus') {
      h += '<input id="busca" class="busca" type="search" placeholder="Buscar nos bizus (todas as demonstrações)" value="' + esc(qbusca).replace(/"/g, '&quot;') + '">';
      h += '<div class="niveis"><button class="pill' + (!qbusca && bizFiltro === 'demo' ? ' on' : '') + '" data-a="bfiltro" data-d="demo">' + rot(demo) + '</button>' +
        '<button class="pill' + (bizFiltro === 'fav' ? ' on' : '') + '" data-a="bfiltro" data-d="fav">Favoritos (' + S.fav.length + ')</button>' +
        [['Ler tudo', 0], ['Tudo oculto', 2]].map(function (o) { return '<button class="pill' + (o[1] === nivel ? ' on' : '') + '" data-a="nivel" data-d="' + o[1] + '">' + o[0] + '</button>'; }).join('') + '</div>';
      h += '<section class="n' + (qbusca.trim() ? 0 : nivel) + '" id="bizsec"><h2>Bizus</h2><div id="bizlist">' + listaBizus() + '</div></section>';
      if (nivel && !qbusca.trim()) h += '<div class="dica">Tente lembrar antes de tocar. Toque num bizu para revelar.</div>';
      return h;
    }
    var opc = sec === 'esquema' ? [['Ler tudo', 0], ['Valores ocultos', 1], ['Tudo oculto', 2]] : [['Ler tudo', 0], ['Tudo oculto', 2]];
    if (d.contas && sec === 'esquema') opc = [['Ler tudo', 0], ['Natureza oculta', 1], ['Grupo e natureza ocultos', 2]];
    h += '<div class="niveis">' + opc.map(function (o) {
      return '<button class="pill' + (o[1] === nivel ? ' on' : '') + '" data-a="nivel" data-d="' + o[1] + '">' + o[0] + '</button>';
    }).join('') + '</div>';
    if (sec === 'esquema') {
      h += '<section class="esq n' + nivel + '"><h2>' + rot(demo) + '</h2><div class="sub">' + esc(d.sub) + '</div>' +
        (d.contas ? '' : '<div class="caso"><b>' + esc(CASO.nome) + '</b> ' + esc(CASO.nota) + '</div>') +
        (d.contas ? tabelaContas(d) : d.tabela ? tabela(d) : linhas(d)) + '</section>';
    } else if (sec === 'caderno') {
      var cd = CADERNO[demo] || [], hh = '', abre = false;
      cd.forEach(function (r) {
        if (r.h) { if (abre) hh += '</div>'; hh += '<div class="cbloco"><h3 class="ch">' + esc(r.h) + '</h3>'; abre = true; return; }
        hh += '<div class="bizu cl ci' + (r.i || 0) + (r.n ? ' nota' : '') + '" data-a="rev"><div class="bt">' + esc(r.t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</div></div>';
      });
      if (abre) hh += '</div>';
      h += '<section class="n' + nivel + '"><h2>' + rot(demo) + '</h2><div class="sub">Igual ao seu bizurário</div>' + hh + '</section>';
    } else if (sec === 'formulas') {
      h += '<section class="n' + nivel + '"><h2>Fórmulas · ' + rot(demo) + '</h2>' + d.formulas.map(function (f) { return '<div class="bizu" data-a="rev"><div class="bt">' + esc(f) + '</div></div>'; }).join('') + '</section>';
    } else {
      h += '<section class="n' + nivel + '"><h2>Como as demonstrações se ligam</h2><div class="sub">Valores da ' + esc(CASO.nome) + '</div>' +
        LIGACOES.map(function (l) { return '<div class="lig" data-a="rev"><b>' + esc(l[0]) + '</b><span>' + esc(l[1]) + '</span></div>'; }).join('') + '</section>';
    }
    if (nivel) h += '<div class="dica">Tente lembrar antes de tocar. Toque num item para revelar.</div>';
    return h;
  }

  // ---------- QUIZ ----------
  function iniciarQuiz(tipo) {
    var l;
    if (tipo === 'srs') l = listaSRS();
    else if (tipo === 'misto') l = shuffle(QUIZ).slice(0, 10);
    else l = shuffle(QUIZ.filter(function (q) { return q.d === tipo; }));
    qz = { tipo: tipo, lista: l, i: 0, ok: 0, resp: null };
  }
  function vQuiz() {
    var h = '<div class="topo"><h1>Quiz</h1></div>';
    if (!qz) {
      var dev = devidas().length, nv = novas().length;
      h += '<section class="hero"><div class="peq">Revisão espaçada</div><div class="grande">' + Math.min(10, dev + nv) + '</div><div class="sub">' +
        dev + ' devidas hoje · ' + nv + ' ainda não vistas. O que você erra volta logo; o que acerta volta com intervalos maiores.</div>' +
        '<div class="btns"><button class="pri" data-a="quizde" data-d="srs">Começar</button></div></section>';
      h += '<section><h2>Certo ou Errado</h2><div class="sub">Oito afirmações por tema, no estilo da prova.</div><div class="pills">' +
        TODAS.map(function (k) { return '<button class="pill' + (k === DODIA ? ' on' : '') + '" data-a="quizde" data-d="' + k + '">' + rot(k) + '</button>'; }).join('') +
        '<button class="pill" data-a="quizde" data-d="misto">Misto (10)</button></div></section>';
      return h;
    }
    if (!qz.lista.length) return h + '<section><h2>Nada por hoje</h2><div class="sub">Não há questões devidas nem novas. Volte amanhã.</div><div class="btns"><button data-a="sairquiz">Voltar</button></div></section>';
    if (qz.i >= qz.lista.length) {
      var n = qz.lista.length, pc = Math.round(100 * qz.ok / n);
      return h + '<section class="hero"><div class="peq">Resultado</div><div class="grande">' + qz.ok + ' / ' + n + '</div><div class="sub">' + pc + '% de acerto</div>' +
        '<div class="btns"><button class="pri" data-a="quizde" data-d="' + qz.tipo + '">' + (qz.tipo === 'srs' ? 'Mais uma rodada' : 'Refazer') + '</button><button data-a="sairquiz">Outro quiz</button></div></section>';
    }
    var q = qz.lista[qz.i];
    h += '<div class="prog"><div style="width:' + Math.round(100 * qz.i / qz.lista.length) + '%"></div></div>' +
      '<section class="q"><div class="peq">' + rot(q.d) + ' · ' + (qz.i + 1) + ' de ' + qz.lista.length + '</div><p class="qt">' + esc(q.t) + '</p>';
    if (qz.resp === null) {
      h += '<div class="ce"><button class="c" data-a="resp" data-d="1">CERTO</button><button class="e" data-a="resp" data-d="0">ERRADO</button></div>';
    } else {
      var acertou = (qz.resp === q.r), r = S.srs[q.id];
      h += '<div class="fb ' + (acertou ? 'sim' : 'nao') + '"><b>' + (acertou ? 'Acertou.' : 'Errou.') + '</b> O item está ' + (q.r ? 'CERTO' : 'ERRADO') + '.<br>' + esc(q.e) +
        '<br><span class="prox">' + (acertou ? 'Volta em ' + INT[r.b] + (INT[r.b] === 1 ? ' dia.' : ' dias.') : 'Volta na próxima rodada.') + '</span></div>' +
        '<div class="btns"><button class="pri" data-a="prox">' + (qz.i + 1 >= qz.lista.length ? 'Ver resultado' : 'Próxima') + '</button></div>' + listaDemo(q.d, true);
    }
    return h + '</section>';
  }

  // ---------- PROGRESSO ----------
  function vProg() {
    var st = streak(), tot = Object.keys(S.dias).filter(function (k) { return S.dias[k].length; }).length;
    var h = '<div class="topo"><h1>Progresso</h1></div><section><div class="nums"><div><b>' + st + '</b><span>dias seguidos</span></div><div><b>' + tot + '</b><span>dias revisados</span></div><div><b>' + devidas().length + '</b><span>devidas hoje</span></div></div>';
    h += '<div class="dots">';
    for (var i = 13; i >= 0; i--) {
      var d = addD(HOJE, -i), f = S.dias[d] && S.dias[d].length;
      h += '<div class="dot' + (f ? ' on' : '') + (i === 0 ? ' hj' : '') + '" title="' + d + '"><span>' + d.slice(8) + '</span></div>';
    }
    h += '</div></section><section><h2>Acertos no quiz</h2>';
    TODAS.forEach(function (k) {
      var ok = 0, no = 0;
      QUIZ.filter(function (q) { return q.d === k; }).forEach(function (q) { var r = S.quiz[q.id]; if (r) { ok += r.ok; no += r.no; } });
      var pc = ok + no ? Math.round(100 * ok / (ok + no)) : 0;
      h += '<div class="barra"><span>' + rot(k) + '</span><div><i style="width:' + pc + '%"></i></div><em>' + (ok + no ? pc + '%' : '—') + '</em></div>';
    });
    var pm = Object.keys(S.mont);
    if (pm.length) {
      h += '</section><section><h2>Montar o esquema</h2><div class="sub">Melhor marca (menos erros):</div>' + pm.map(function (k) {
        var p = k.split(':'); return '<div class="barra"><span>' + rot(p[0]) + '</span><div></div><em>' + S.mont[k] + '</em></div>';
      }).join('');
    }
    h += '</section><section><h2>Lembrete diário</h2><div class="sub">Uma notificação por dia com o bizu do dia.</div>' +
      '<div class="lem"><label class="sw"><input type="checkbox" id="lemon"' + (S.lem.on ? ' checked' : '') + '><span></span></label>' +
      '<input type="time" id="hora" value="' + p2(S.lem.h) + ':' + p2(S.lem.m) + '"></div>' +
      '<div class="btns"><button data-a="testar">Testar notificação</button></div></section>';
    h += '<section><h2>Backup</h2><div class="sub">Guarde o progresso (dias, quiz, favoritos). Para trocar de celular, copie o texto e cole lá.</div>' +
      '<div class="btns"><button data-a="bkpshare">Compartilhar</button><button data-a="bkpcopy">Copiar</button></div>' +
      '<textarea id="bkp" class="bkp" rows="3" placeholder="Cole aqui o backup para importar"></textarea>' +
      '<div class="btns"><button data-a="bkpimp">Importar backup</button></div>' + (msg ? '<div class="sub" style="text-align:center">' + esc(msg) + '</div>' : '') + '</section>' +
      '<section><div class="btns"><button class="perigo" data-a="zerar">Zerar progresso</button></div></section>';
    return h;
  }

  function render() {
    var v = tela === 'passos' ? vPassos() : tela === 'inicio' ? vInicio() : tela === 'erradas' ? vErradas() : tela === 'hoje' ? vHoje() : tela === 'estudar' ? vEstudar() : tela === 'quiz' ? vQuiz() : vProg();
    $('main').innerHTML = v;
    if (destaque && tela === 'estudar' && sec === 'bizus') {
      var el = $('bz_' + destaque.replace(':', '_')); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' });
    } else $('main').scrollTop = 0;
    document.body.className = (tela === 'inicio' || tela === 'erradas') ? 'sem-nav' : '';
    var bs = document.querySelectorAll('nav button');
    for (var i = 0; i < bs.length; i++) bs[i].className = bs[i].getAttribute('data-t') === tela ? 'on' : '';
  }
  function ir(t) { tela = t; if (t !== 'quiz') qz = null; destaque = null; render(); }
  function abrirBizu(k) {
    var p = k.split(':'); if (!BIZUS[p[0]]) return;
    demo = p[0]; sec = 'bizus'; nivel = 2; qbusca = ''; bizFiltro = 'demo'; destaque = k; tela = 'estudar'; qz = null; render();
  }
  window.__abrirBizu = abrirBizu;

  function backupTexto() { return JSON.stringify({ app: 'revisao-da-noite', v: 2, dados: S }); }
  function copiar(t) {
    try { if (window.Android && window.Android.copiar) { window.Android.copiar(t); return true; } } catch (e) {}
    try { navigator.clipboard.writeText(t); return true; } catch (e) {}
    return false;
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a],[data-t]');
    if (!el) return;
    if (el.hasAttribute('data-t')) { ir(el.getAttribute('data-t')); return; }
    var a = el.getAttribute('data-a'), d = el.getAttribute('data-d');
    if (a === 'rev') { if (el.closest('.n1,.n2')) el.classList.toggle('show'); else if (el.classList.contains('bizu')) el.classList.toggle('show'); return; }
    if (a === 'fav') {
      var i = S.fav.indexOf(d); if (i >= 0) S.fav.splice(i, 1); else S.fav.push(d); sv();
      el.className = 'star' + (i < 0 ? ' on' : ''); el.textContent = i < 0 ? '★' : '☆';
      if (bizFiltro === 'fav' && i >= 0 && !qbusca.trim()) $('bizlist').innerHTML = listaBizus();
      return;
    }
    if (a === 'pstart') { tela = 'passos'; iniciarPassos(d); render(); }
    else if (a === 'pshow') { if (ps) ps.mostrar = true; render(); }
    else if (a === 'prate') { avaliar(+d); render(); }
    else if (a === 'pend') { ps = null; render(); }
    else if (a === 'abrir') { tela = d; qz = null; destaque = null; if (d === 'erradas') buscarErradas(); render(); }
    else if (a === 'erupd') { erEstado = ''; buscarErradas(); render(); }
    else if (a === 'ernivel') { erNivel = +d; render(); }
    else if (a === 'estudar') { demo = d; sec = (CADERNO[d] ? 'caderno' : 'esquema'); nivel = 2; tela = 'estudar'; qz = null; destaque = null; render(); }
    else if (a === 'sec') { sec = d; destaque = null; render(); }
    else if (a === 'nivel') { nivel = +d; render(); }
    else if (a === 'bfiltro') { bizFiltro = d; qbusca = ''; destaque = null; render(); }
    else if (a === 'abrirbizu') abrirBizu(d);
    else if (a === 'mmodo') { iniciarMontar(d); render(); }
    else if (a === 'mont') {
      var idx = +d;
      if (idx === mt.pos) { mt.pos++; mt.flash = -1; if (mt.pos >= mt.itens.length) { var key = mt.demo + ':' + mt.modo; if (S.mont[key] === undefined || mt.erros < S.mont[key]) { S.mont[key] = mt.erros; sv(); } } }
      else { mt.erros++; mt.flash = idx; }
      render();
    }
    else if (a === 'quizde') { iniciarQuiz(d); tela = 'quiz'; render(); }
    else if (a === 'sairquiz') { qz = null; render(); }
    else if (a === 'resp') {
      var q = qz.lista[qz.i], resp = d === '1', ok = (resp === q.r);
      qz.resp = resp; if (ok) qz.ok++;
      var r = S.quiz[q.id] = S.quiz[q.id] || { ok: 0, no: 0 };
      if (ok) r.ok++; else r.no++;
      srsAtualiza(q.id, ok); sv(); render();
    }
    else if (a === 'prox') {
      qz.i++; qz.resp = null;
      if (qz.i >= qz.lista.length && qz.tipo === DODIA) marcar(DODIA);
      render();
    }
    else if (a === 'concluir') { if (feitoHoje()) { S.dias[HOJE] = S.dias[HOJE].filter(function (x) { return x !== DODIA; }); sv(); } else marcar(DODIA); render(); }
    else if (a === 'testar') { try { if (window.Android) window.Android.testar(); } catch (err) {} }
    else if (a === 'bkpshare') {
      try { if (window.Android && window.Android.compartilhar) { window.Android.compartilhar(backupTexto()); return; } } catch (err) {}
      msg = copiar(backupTexto()) ? 'Backup copiado.' : 'Não foi possível compartilhar.'; render();
    }
    else if (a === 'bkpcopy') { msg = copiar(backupTexto()) ? 'Backup copiado. Cole onde quiser guardar.' : 'Não foi possível copiar.'; render(); }
    else if (a === 'bkpimp') {
      var txt = ($('bkp') && $('bkp').value || '').trim(), obj = null;
      try { obj = JSON.parse(txt); } catch (err) {}
      if (!obj || obj.app !== 'revisao-da-noite' || !obj.dados || typeof obj.dados.dias !== 'object') { msg = 'Texto de backup inválido.'; render(); return; }
      if (el.getAttribute('data-c') !== '1') { el.setAttribute('data-c', '1'); el.textContent = 'Toque de novo para substituir o progresso atual'; return; }
      S = obj.dados; S.dias = S.dias || {}; S.quiz = S.quiz || {}; S.srs = S.srs || {}; S.fav = S.fav || []; S.mont = S.mont || {};
      S.lem = S.lem || { on: true, h: 19, m: 0 }; sv(); agendar(); msg = 'Backup importado.'; render();
    }
    else if (a === 'zerar') {
      if (el.getAttribute('data-c') === '1') { S.dias = {}; S.quiz = {}; S.srs = {}; S.fav = []; S.mont = {}; sv(); render(); }
      else { el.setAttribute('data-c', '1'); el.textContent = 'Toque de novo para confirmar'; }
    }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'busca') {
      qbusca = e.target.value; destaque = null;
      var sec2 = $('bizsec'); if (sec2) sec2.className = 'n' + (qbusca.trim() ? 0 : nivel);
      $('bizlist').innerHTML = listaBizus();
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
    if (tela === 'passos' && ps) { ps = null; render(); return true; }
    if (tela === 'erradas') { tela = 'inicio'; render(); return true; }
    if (tela === 'hoje') { tela = 'inicio'; render(); return true; }
    if (tela !== 'inicio') { ir('hoje'); return true; }
    return false;
  };

  render();
  buscarErradas();
  agendar();
  var m = /[#&]k=([A-Z]+:\d+)/.exec(location.hash || '');
  if (m) abrirBizu(m[1]);
})();
