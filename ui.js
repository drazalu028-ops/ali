function $(id) { return document.getElementById(id); }

var PRES = {
  t7: "module secure_fsm_trojan(\n input clk, input rst, input trigger_in, input data_in,\n output reg alarm_out, output wire valid_out\n);\n reg c0, c1, c2;\n wire n0, n1, n2, trojan_hit, shadow_dead;\n assign valid_out = data_in ^ c0;\n assign n0 = trigger_in & ~c0;\n assign n1 = trigger_in & (c0 ^ c1);\n assign n2 = trigger_in & (c2 ^ (c0 & c1));\n always @(posedge clk) begin\n  if (rst) begin c0 <= 1'b0; c1 <= 1'b0; c2 <= 1'b0; alarm_out <= 1'b0; end\n  else begin c0 <= n0; c1 <= n1; c2 <= n2; alarm_out <= trojan_hit; end\n end\n assign trojan_hit = c2 & c1 & ~c0;\n assign shadow_dead = data_in & ~data_in;\nendmodule",
  d16: "module subtle_trojan_alu(\n input clk, input rst, input a, input b, input k0, input k1, input k2, input k3,\n output wire y_out, output reg alarm_out\n);\n wire rare_cond, shadow_leak, p1, p2;\n assign p1 = a ^ b;\n assign y_out = p1 & ~rst;\n assign p2 = k0 & k1 & k2 & k3 & a & ~b;\n assign rare_cond = p2 & p1;\n assign shadow_leak = (k0 ^ k3) & (k1 & k2);\n always @(posedge clk) begin\n  if (rst) alarm_out <= 1'b0; else alarm_out <= rare_cond;\n end\nendmodule"
};

function loadPre(k) {
  $('ed').value = PRES[k];
  $('tw').value = 'alarm_out';
  runAudit();
}

function saveOff() {
  var blob = new Blob([document.documentElement.outerHTML], { type: 'text/html' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'EDA_Pro.html';
  a.click();
}

function sw(id, b) {
  document.querySelectorAll('.pane,.tab').forEach(function(x) { x.classList.remove('act'); });
  $(id).classList.add('act');
  b.classList.add('act');
}

function upF(e) {
  var f = e.target.files[0];
  if (!f) return;
  var r = new FileReader();
  r.onload = function(v) { $('ed').value = v.target.result; };
  r.readAsText(f);
}

function sim(c, seq) {
  var st = {};
  c.dff.forEach(function(d) { st[d.o] = 0; });
  return seq.map(function(sp) {
    var w = {};
    c.pis.forEach(function(p) { w[p] = (sp[p] || 0) & 1; });
    c.dff.forEach(function(d) { w[d.o] = st[d.o]; });
    c.ord.forEach(function(g) {
      var i = g.ins.map(function(x) { return w[x] || 0; });
      w[g.o] = g.t === 'C0' ? 0 : g.t === 'C1' ? 1 : g.t === 'BUF' ? i[0] : g.t === 'NOT' ? 1 - i[0] : g.t === 'AND' ? +i.every(function(x) { return x === 1; }) : g.t === 'NAND' ? +!i.every(function(x) { return x === 1; }) : g.t === 'OR' ? +i.some(function(x) { return x === 1; }) : g.t === 'NOR' ? +!i.some(function(x) { return x === 1; }) : g.t === 'XOR' ? i.reduce(function(a, b) { return a ^ b; }, 0) : 1 - i.reduce(function(a, b) { return a ^ b; }, 0);
    });
    var nx = {};
    c.dff.forEach(function(d) { nx[d.o] = w[d.ins[0]] || 0; });
    st = nx;
    return w;
  });
}

function unroll(c, act, sat, cyc) {
  var tv = new Array();
  function enc(g, iv) {
    if (g.t === 'C0') { var v0 = sat.v(); sat.add([-v0]); return v0; }
    if (g.t === 'C1') { var v1 = sat.v(); sat.add([v1]); return v1; }
    if (g.t === 'BUF') return iv[0];
    if (g.t === 'NOT') { var o = sat.v(); sat.not(iv[0], o); return o; }
    var a = iv[0], b = { AND: 'AND', NAND: 'AND', OR: 'OR', NOR: 'OR', XOR: 'XOR', XNOR: 'XOR' }[g.t];
    for (var i = 1; i < iv.length; i++) {
      var t = sat.v();
      if (b === 'AND') sat.and(a, iv[i], t);
      else if (b === 'OR') sat.or(a, iv[i], t);
      else sat.xor(a, iv[i], t);
      a = t;
    }
    if (g.t === 'NAND' || g.t === 'NOR' || g.t === 'XNOR') { var n = sat.v(); sat.not(a, n); return n; }
    return a;
  }
  for (var t = 0; t < cyc; t++) {
    var w = {};
    c.pis.forEach(function(p) { if (act.has(p)) w[p] = sat.v(); });
    c.dff.forEach(function(d) {
      if (act.has(d.o)) {
        if (t === 0) { var q = sat.v(); sat.add([-q]); w[d.o] = q; }
        else w[d.o] = tv[t - 1][d.ins[0]];
      }
    });
    c.ord.forEach(function(g) { if (act.has(g.o)) w[g.o] = enc(g, g.ins.map(function(i) { return w[i]; })); });
    tv.push(w);
  }
  return tv;
}
var patched = '';

function runAudit() {
  var t0 = performance.now();
  var code = $('ed').value;
  var tw = $('tw').value.trim();
  var mc = +$('bc').value || 15;
  var sd = +$('sd').value || 2000;
  var autoM = code.match(/\b(alarm\w*|alert\w*|payload\w*|trojan\w*|leak\w*)\b/i);
  if (autoM && !code.includes(tw)) {
    tw = autoM[1];
    $('tw').value = tw;
  }
  var c;
  try {
    c = parseCkt(code);
  } catch (e) {
    alert('Syntax Error: ' + e.message);
    return;
  }
  if (!c.w.has(tw) && c.pos.length > 0) {
    tw = c.pos[c.pos.length - 1];
    $('tw').value = tw;
  }
  var rSeq = Array.from({ length: sd }, function() {
    var s = {};
    c.pis.forEach(function(p) { s[p] = p === 'rst' ? 0 : +(Math.random() > 0.5); });
    return s;
  });
  var rTr = sim(c, rSeq);
  var coiP = c.coi(c.pos);
  var shd = Array.from(c.w).filter(function(x) { return !coiP.has(x) && !x.startsWith('aux'); });
  var sus = new Array();
  Array.from(c.w).forEach(function(w) {
    if (c.pis.includes(w) || w.startsWith('aux')) return;
    var p1 = rTr.reduce(function(a, s) { return a + (s[w] || 0); }, 0) / sd;
    var act = Math.min(p1, 1 - p1);
    var isS = shd.includes(w);
    if (isS || act <= 0.02) {
      sus.push({
        w: w,
        tp: isS ? 'Shadow' : 'Rare',
        act: (act * 100).toFixed(2) + '%',
        rk: isS ? 96 : Math.round((1 - act / 0.02) * 85 + 10)
      });
    }
  });
  var cex = null, bc = -1;
  var hCoi = c.w.has(tw) ? c.coi([tw]) : new Set();
  if (c.w.has(tw)) {
    for (var k = 1; k <= mc; k++) {
      var s = new Sat();
      var tv = unroll(c, hCoi, s, k);
      s.add([tv[k - 1][tw]]);
      var r = s.solve(1800);
      if (r.st === 'SAT') {
        cex = sim(c, Array.from({ length: k }, function(_, i) {
          var st = {};
          c.pis.forEach(function(p) { st[p] = tv[i][p] && r.m[tv[i][p]] ? 1 : 0; });
          return st;
        }));
        bc = k;
        break;
      }
    }
  }
  $('mg').innerText = Object.keys(c.g).filter(function(k) { return !k.startsWith('aux'); }).length + ' / ' + c.dff.length;
  $('mc').innerText = c.crit();
  $('mt').innerText = sus.length;
  $('tm').innerText = (performance.now() - t0).toFixed(1) + ' ms';
  var b = $('ban');
  if (bc !== -1) {
    b.className = 'ban s-no';
    b.innerHTML = 'UNSAFE (SAT) - Trojan Active on [' + tw + '] at Cycle ' + bc;
  } else if (sus.length) {
    b.className = 'ban s-no';
    b.innerHTML = 'WARNING - Detected ' + sus.length + ' Anomalies!';
  } else {
    b.className = 'ban s-ok';
    b.innerHTML = 'PROVEN SAFE (UNSAT) up to ' + mc + ' cycles.';
  }
  $('tb').innerHTML = sus.length ? sus.map(function(x) {
    return '<tr><td>' + x.w + '</td><td>' + x.tp + '</td><td>' + x.act + '</td><td>' + x.rk + '%</td></tr>';
  }).join('') : '<tr><td colspan="4">Clean</td></tr>';
  drawW(c, cex || rTr.slice(0, 12), tw, bc);
  drawS(c, hCoi, new Set(shd), tw);
  patched = code
    .replace(/output\s+reg\s+(valid_out\b)/g, 'output wire $1')
    .replace(new RegExp('(' + tw + '\\s*<=\\s*)([^;]+);', 'g'), "$11'b0; // Patched")
    .replace(new RegExp('(assign\\s+' + tw + '\\s*=\\s*)([^;]+);', 'g'), "$11'b0; // Patched");
  $('pe').value = patched;
}

function qSim() {
  var c = parseCkt($('ed').value), tw = $('tw').value.trim();
  drawW(c, sim(c, Array.from({ length: 10 }, function() {
    var s = {};
    c.pis.forEach(function(p) { s[p] = p === 'rst' ? 0 : 1; });
    return s;
  })), tw, -1);
}

function cpP() { navigator.clipboard.writeText(patched); alert('Copied!'); }
function apP() { $('ed').value = patched; runAudit(); }

function drawW(c, tr, tw, bc) {
  var cv = $('wc');
  var sigs = Array.from(new Set(new Array().concat(c.pis, c.dff.map(function(d) { return d.o; }), c.pos)));
  var rh = 28, lp = 85, cw = 42;
  cv.width = Math.max(480, lp + tr.length * cw + 20);
  cv.height = Math.max(160, sigs.length * rh + 25);
  var ctx = cv.getContext('2d');
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.font = '11px monospace';
  for (var t = 0; t < tr.length; t++) {
    var x = lp + t * cw;
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, cv.height); ctx.stroke();
    ctx.fillStyle = (t + 1 === bc) ? '#f43f5e' : '#94a3b8';
    ctx.fillText('C' + (t + 1), x + 10, 12);
  }
  sigs.forEach(function(s, i) {
    var y0 = 24 + i * rh, tg = s === tw;
    ctx.fillStyle = tg ? '#fda4af' : '#e2e8f0';
    ctx.fillText(s.slice(0, 10), 5, y0 + 14);
    ctx.strokeStyle = tg ? '#f43f5e' : '#38bdf8';
    ctx.lineWidth = tg ? 2.2 : 1.5;
    ctx.beginPath();
    for (var t = 0; t < tr.length; t++) {
      var v = tr[t][s] || 0, x1 = lp + t * cw, y = v ? y0 + 4 : y0 + 18;
      if (t === 0) ctx.moveTo(x1, y);
      else ctx.lineTo(x1, y);
      ctx.lineTo(x1 + cw, y);
    }
    ctx.stroke();
  });
}

function drawS(c, hCoi, shd, tw) {
  var ns = new Array().concat(c.pis, Object.keys(c.g).filter(function(k) { return !k.startsWith('aux'); }));
  var w = Math.max(500, ns.length * 78), pos = {};
  var s = '<svg width="' + w + '" height="200" xmlns="http://w3.org">';
  ns.forEach(function(n, i) {
    pos[n] = { x: 38 + i * 74, y: c.pis.includes(n) ? 35 : (c.g[n] && c.g[n].t === 'DFF' ? 100 : 165) };
  });
  Object.values(c.g).forEach(function(g) {
    if (!pos[g.o]) return;
    g.ins.forEach(function(i) {
      if (pos[i]) {
        s += '<line x1="' + pos[i].x + '" y1="' + pos[i].y + '" x2="' + pos[g.o].x + '" y2="' + pos[g.o].y + '" stroke="' + (hCoi.has(g.o) && hCoi.has(i) ? '#f43f5e' : '#334155') + '" stroke-width="1.5"/>';
      }
    });
  });
  ns.forEach(function(n) {
    var p = pos[n];
    var fl = n === tw ? '#881337' : shd.has(n) ? '#78350f' : '#0f172a';
    var st = n === tw ? '#f43f5e' : shd.has(n) ? '#f59e0b' : '#38bdf8';
    var lb = c.g[n] ? n + '(' + c.g[n].t + ')' : n;
    s += '<rect x="' + (p.x - 32) + '" y="' + (p.y - 12) + '" width="64" height="24" rx="5" fill="' + fl + '" stroke="' + st + '" stroke-width="1.5"/><text x="' + p.x + '" y="' + (p.y + 4) + '" fill="#fff" font-size="9" font-family="monospace" text-anchor="middle">' + lb.slice(0, 11) + '</text>';
  });
  $('sb').innerHTML = s + '</svg>';
}

loadPre('t7');
