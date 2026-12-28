function Ckt() {
  this.pis = new Array(); this.pos = new Array(); this.g = {};
  this.w = new Set(); this.dff = new Array(); this.ord = new Array(); this.aid = 0;
}
Ckt.prototype.pi = function(x) { if (!this.pis.includes(x)) { this.pis.push(x); this.w.add(x); } };
Ckt.prototype.po = function(x) { if (!this.pos.includes(x)) { this.pos.push(x); this.w.add(x); } };
Ckt.prototype.gate = function(t, ins, o) {
  if (this.g[o]) return o;
  var n = { t: t.toUpperCase(), ins: Array.from(ins), o: o };
  this.g[o] = n; this.w.add(o);
  ins.forEach(function(i) { this.w.add(i); }, this);
  if (n.t === 'DFF') this.dff.push(n);
  return o;
};
Ckt.prototype.aux = function() { return 'aux' + (++this.aid); };
Ckt.prototype.expr = function(s) {
  s = s.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    var d = 0, ok = true;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === '(') d++; else if (s[i] === ')') d--;
      if (d === 0 && i < s.length - 1) { ok = false; break; }
    }
    if (ok) s = s.slice(1, -1).trim(); else break;
  }
  var ops = [['|', 'OR'], ['^', 'XOR'], ['&', 'AND']];
  for (var k = 0; k < ops.length; k++) {
    var op = ops[k][0], gt = ops[k][1], d2 = 0, p = new Array(), l = 0;
    for (var j = 0; j < s.length; j++) {
      if (s[j] === '(') d2++; else if (s[j] === ')') d2--;
      else if (d2 === 0 && s[j] === op) { p.push(s.slice(l, j)); l = j + 1; }
    }
    if (p.length > 0) {
      p.push(s.slice(l));
      var self = this;
      return this.gate(gt, p.map(function(x) { return self.expr(x); }), this.aux());
    }
  }
  if (s.startsWith('~') || s.startsWith('!')) return this.gate('NOT', [this.expr(s.slice(1))], this.aux());
  if (s === "1'b0" || s === '0') return this.gate('C0', new Array(), this.aux());
  if (s === "1'b1" || s === '1') return this.gate('C1', new Array(), this.aux());
  return s;
};
Ckt.prototype.comp = function() {
  var self = this;
  this.w.forEach(function(x) { if (!self.pis.includes(x) && !self.g[x]) self.pi(x); });
  var cb = Object.values(this.g).filter(function(x) { return x.t !== 'DFF'; }), deg = {}, adj = {};
  cb.forEach(function(x) {
    deg[x.o] = 0;
    x.ins.forEach(function(i) {
      if (self.g[i] && self.g[i].t !== 'DFF') { deg[x.o]++; (adj[i] = adj[i] || new Array()).push(x.o); }
    });
  });
  var q = Object.keys(deg).filter(function(k) { return deg[k] === 0; });
  while (q.length > 0) {
    var cur = q.shift();
    this.ord.push(this.g[cur]);
    (adj[cur] || new Array()).forEach(function(nxt) { if (--deg[nxt] === 0) q.push(nxt); });
  }
  if (this.ord.length !== cb.length) throw new Error('Combinational Loop');
};
Ckt.prototype.coi = function(ts) {
  var v = new Set(ts), q = Array.from(ts);
  while (q.length > 0) {
    var x = q.shift(), g = this.g[x];
    if (g) g.ins.forEach(function(i) { if (!v.has(i)) { v.add(i); q.push(i); } });
  }
  return v;
};
Ckt.prototype.crit = function() {
  var d = {}; this.w.forEach(function(x) { d[x] = 0; });
  this.ord.forEach(function(g) {
    var m = 0; g.ins.forEach(function(i) { if (d[i] > m) m = d[i]; }); d[g.o] = m + 1;
  });
  return Math.max(0, Math.max.apply(null, Object.values(d)));
};

function parseCkt(code) {
  var c = new Ckt(), clks = new Set(['clk', 'clock', 'CLK', 'CLOCK']);
  if (code.includes('INPUT(')) {
    code.split('\n').forEach(function(r) {
      var l = r.split('#')[0].trim(); if (!l) return;
      if (l.toUpperCase().startsWith('INPUT(')) c.pi(l.slice(6, -1).trim());
      else if (l.toUpperCase().startsWith('OUTPUT(')) c.po(l.slice(7, -1).trim());
      else if (l.includes('=')) {
        var sp = l.split('='), p = sp[1].indexOf('(');
        c.gate(sp[1].slice(0, p).trim(), sp[1].slice(p + 1, sp[1].lastIndexOf(')')).split(',').map(function(x) { return x.trim(); }), sp[0].trim());
      }
    });
    c.comp(); return c;
  }
  var cl = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
  var mm = cl.match(/module\s+\w+\s*\(([\s\S]*?)\)\s*;/);
  if (mm) mm[1].split(',').forEach(function(p) {
    var k = p.trim().split(/\s+/), n = k[k.length - 1];
    if (p.includes('input') && !clks.has(n)) c.pi(n); else if (p.includes('output')) c.po(n);
  });
  var na = cl.replace(/always\s*@\s*\(\s*posedge\s+(\w+)\s*\)\s*(?:begin([\s\S]*?)end|([^;]+;))/g, function(_, ck, b1, b2) {
    clks.add(ck);
    var b = (b1 || b2 || '').trim();
    var ie = b.match(/if\s*\(\s*(~?\w+)\s*\)\s*(?:begin([\s\S]*?)end|([^;]+;))\s*else\s*(?:begin([\s\S]*?)end|([^;]+;))/);
    if (ie) {
      var rst = ie[1].trim(), rb = (ie[2] || ie[3] || '').trim(), nb = (ie[4] || ie[5] || '').trim(), nm = {};
      nb.split(';').forEach(function(s) { if (s.includes('<=')) { var sp = s.split('<='); nm[sp[0].trim()] = sp[1].trim(); } });
      rb.split(';').forEach(function(s) {
        if (s.includes('<=')) {
          var sp = s.split('<='), rg = sp[0].trim(), ex = nm[rg] || rg;
          c.gate('DFF', [c.expr(sp[1].includes('0') ? '(~' + rst + ')&(' + ex + ')' : '(' + rst + ')|(' + ex + ')')], rg);
        }
      });
    } else b.split(';').forEach(function(s) { if (s.includes('<=')) { var sp = s.split('<='); c.gate('DFF', [c.expr(sp[1])], sp[0].trim()); } });
    return '';
  });
  na.split(';').forEach(function(r) {
    var s = r.replace(/\s+/g, ' ').trim();
    if (!s || s.startsWith('module ') || s === 'endmodule') return;
    if (s.startsWith('input ')) s.replace(/^input\s+(?:wire\s+|reg\s+)?/, '').split(',').forEach(function(x) { if (x.trim() && !clks.has(x.trim())) c.pi(x.trim()); });
    else if (s.startsWith('output ')) s.replace(/^output\s+(?:wire\s+|reg\s+)?/, '').split(',').forEach(function(x) { if (x.trim()) c.po(x.trim()); });
    else if (s.startsWith('assign ')) { var sp = s.slice(7).split('='), w = c.expr(sp[1]); if (w !== sp[0].trim()) c.gate('BUF', [w], sp[0].trim()); }
  });
  c.comp(); return c;
}

function sim(c, seq) {
  var st = {}; c.dff.forEach(function(d) { st[d.o] = 0; });
  return seq.map(function(sp) {
    var w = {}; c.pis.forEach(function(p) { w[p] = (sp[p] || 0) & 1; }); c.dff.forEach(function(d) { w[d.o] = st[d.o]; });
    c.ord.forEach(function(g) {
      var i = g.ins.map(function(x) { return w[x] || 0; });
      w[g.o] = g.t === 'C0' ? 0 : g.t === 'C1' ? 1 : g.t === 'BUF' ? i[0] : g.t === 'NOT' ? 1 - i[0] : g.t === 'AND' ? +i.every(function(x) { return x === 1; }) : g.t === 'NAND' ? +!i.every(function(x) { return x === 1; }) : g.t === 'OR' ? +i.some(function(x) { return x === 1; }) : g.t === 'NOR' ? +!i.some(function(x) { return x === 1; }) : g.t === 'XOR' ? i.reduce(function(a, b) { return a ^ b; }, 0) : 1 - i.reduce(function(a, b) { return a ^ b; }, 0);
    });
    var nx = {}; c.dff.forEach(function(d) { nx[d.o] = w[d.ins[0]] || 0; }); st = nx; return w;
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
      if (b === 'AND') sat.and(a, iv[i], t); else if (b === 'OR') sat.or(a, iv[i], t); else sat.xor(a, iv[i], t);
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
  var t0 = performance.now(), code = $('ed').value, tw = $('tw').value.trim(), mc = +$('bc').value || 15, sd = +$('sd').value || 2000;
  var c;
  try { c = parseCkt(code); } catch (e) { alert('Syntax Error: ' + e.message); return; }
  var rSeq = Array.from({ length: sd }, function() { var s = {}; c.pis.forEach(function(p) { s[p] = p === 'rst' ? 0 : +(Math.random() > 0.5); }); return s; });
  var rTr = sim(c, rSeq), coiP = c.coi(c.pos), shd = Array.from(c.w).filter(function(x) { return !coiP.has(x) && !x.startsWith('aux'); }), sus = new Array();
  Array.from(c.w).forEach(function(w) {
    if (c.pis.includes(w) || w.startsWith('aux')) return;
    var p1 = rTr.reduce(function(a, s) { return a + (s[w] || 0); }, 0) / sd, act = Math.min(p1, 1 - p1), isS = shd.includes(w);
    if (isS || act <= 0.02) sus.push({ w: w, tp: isS ? 'Shadow Logic' : 'Rare-Trigger', act: (act * 100).toFixed(2) + '%', rk: isS ? 96 : Math.round((1 - act / 0.02) * 85 + 10) });
  });
  var cex = null, bc = -1, hCoi = c.w.has(tw) ? c.coi([tw]) : new Set();
  if (c.w.has(tw)) {
    for (var k = 1; k <= mc; k++) {
      var s = new Sat(), tv = unroll(c, hCoi, s, k);
      s.add([tv[k - 1][tw]]);
      var r = s.solve(1800);
      if (r.st === 'SAT') {
        cex = sim(c, Array.from({ length: k }, function(_, i) { var st = {}; c.pis.forEach(function(p) { st[p] = tv[i][p] && r.m[tv[i][p]] ? 1 : 0; }); return st; }));
        bc = k; break;
      }
    }
  }
  $('mg').innerText = Object.keys(c.g).filter(function(k) { return !k.startsWith('aux'); }).length + ' / ' + c.dff.length;
  $('mc').innerText = c.crit(); $('mt').innerText = sus.length; $('tm').innerText = (performance.now() - t0).toFixed(1) + ' ms';
  var b = $('ban');
  if (bc !== -1) { b.className = 'ban s-no'; b.innerHTML = 'UNSAFE (SAT) - Trojan Active on [<b>' + tw + '</b>] at Cycle <b>' + bc + '</b>'; }
