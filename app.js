function Ckt() {
  this.pis = new Array();
  this.pos = new Array();
  this.g = {};
  this.w = new Set();
  this.dff = new Array();
  this.ord = new Array();
  this.aid = 0;
}

Ckt.prototype.pi = function(x) {
  if (!this.pis.includes(x)) {
    this.pis.push(x);
    this.w.add(x);
  }
};

Ckt.prototype.po = function(x) {
  if (!this.pos.includes(x)) {
    this.pos.push(x);
    this.w.add(x);
  }
};

Ckt.prototype.gate = function(t, ins, o) {
  if (this.g[o]) return o;
  var n = { t: t.toUpperCase(), ins: Array.from(ins), o: o };
  this.g[o] = n;
  this.w.add(o);
  var self = this;
  ins.forEach(function(i) { self.w.add(i); });
  if (n.t === 'DFF') this.dff.push(n);
  return o;
};

Ckt.prototype.aux = function() {
  return 'aux' + (++this.aid);
};

Ckt.prototype.expr = function(s) {
  s = s.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    var d = 0, ok = true;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === '(') d++;
      else if (s[i] === ')') d--;
      if (d === 0 && i < s.length - 1) { ok = false; break; }
    }
    if (ok) s = s.slice(1, -1).trim();
    else break;
  }
  var ops = [['|', 'OR'], ['^', 'XOR'], ['&', 'AND']];
  for (var k = 0; k < ops.length; k++) {
    var op = ops[k][0], gt = ops[k][1], d2 = 0, p = new Array(), l = 0;
    for (var j = 0; j < s.length; j++) {
      if (s[j] === '(') d2++;
      else if (s[j] === ')') d2--;
      else if (d2 === 0 && s[j] === op) {
        p.push(s.slice(l, j));
        l = j + 1;
      }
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
  this.w.forEach(function(x) {
    if (!self.pis.includes(x) && !self.g[x]) self.pi(x);
  });
  var cb = Object.values(this.g).filter(function(x) { return x.t !== 'DFF'; }), deg = {}, adj = {};
  cb.forEach(function(x) {
    deg[x.o] = 0;
    x.ins.forEach(function(i) {
      if (self.g[i] && self.g[i].t !== 'DFF') {
        deg[x.o]++;
        (adj[i] = adj[i] || new Array()).push(x.o);
      }
    });
  });
  var q = Object.keys(deg).filter(function(k) { return deg[k] === 0; });
  while (q.length > 0) {
    var cur = q.shift();
    this.ord.push(this.g[cur]);
    (adj[cur] || new Array()).forEach(function(nxt) {
      if (--deg[nxt] === 0) q.push(nxt);
    });
  }
  if (this.ord.length !== cb.length) throw new Error('Combinational Loop');
};

Ckt.prototype.coi = function(ts) {
  var v = new Set(ts), q = Array.from(ts);
  while (q.length > 0) {
    var x = q.shift(), g = this.g[x];
    if (g) g.ins.forEach(function(i) {
      if (!v.has(i)) { v.add(i); q.push(i); }
    });
  }
  return v;
};

Ckt.prototype.crit = function() {
  var d = {};
  this.w.forEach(function(x) { d[x] = 0; });
  this.ord.forEach(function(g) {
    var m = 0;
    g.ins.forEach(function(i) { if (d[i] > m) m = d[i]; });
    d[g.o] = m + 1;
  });
  return Math.max(0, Math.max.apply(null, Object.values(d)));
};

function parseCkt(code) {
  var c = new Ckt(), clks = new Set(['clk', 'clock', 'CLK', 'CLOCK']);
  if (code.includes('INPUT(')) {
    code.split('\n').forEach(function(r) {
      var l = r.split('#')[0].trim();
      if (!l) return;
      if (l.toUpperCase().startsWith('INPUT(')) c.pi(l.slice(6, -1).trim());
      else if (l.toUpperCase().startsWith('OUTPUT(')) c.po(l.slice(7, -1).trim());
      else if (l.includes('=')) {
        var sp = l.split('='), p = sp[1].indexOf('(');
        var ins = sp[1].slice(p + 1, sp[1].lastIndexOf(')')).split(',').map(function(x) { return x.trim(); });
        c.gate(sp[1].slice(0, p).trim(), ins, sp[0].trim());
      }
    });
    c.comp();
    return c;
  }
  var cl = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
  var mm = cl.match(/module\s+\w+\s*\(([\s\S]*?)\)\s*;/);
  if (mm) {
    mm[1].split(',').forEach(function(p) {
      var k = p.trim().split(/\s+/), n = k[k.length - 1];
      if (p.includes('input') && !clks.has(n)) c.pi(n);
      else if (p.includes('output')) c.po(n);
    });
  }
  var na = cl.replace(/always\s*@\s*\(\s*posedge\s+(\w+)\s*\)\s*(?:begin([\s\S]*?)end|([^;]+;))/g, function(_, ck, b1, b2) {
    clks.add(ck);
    var b = (b1 || b2 || '').trim();
    var ie = b.match(/if\s*\(\s*(~?\w+)\s*\)\s*(?:begin([\s\S]*?)end|([^;]+;))\s*else\s*(?:begin([\s\S]*?)end|([^;]+;))/);
    if (ie) {
      var rst = ie[1].trim(), rb = (ie[2] || ie[3] || '').trim(), nb = (ie[4] || ie[5] || '').trim(), nm = {};
      nb.split(';').forEach(function(s) {
        if (s.includes('<=')) { var sp = s.split('<='); nm[sp[0].trim()] = sp[1].trim(); }
      });
      rb.split(';').forEach(function(s) {
        if (s.includes('<=')) {
          var sp = s.split('<='), rg = sp[0].trim(), ex = nm[rg] || rg;
          c.gate('DFF', [c.expr(sp[1].includes('0') ? '(~' + rst + ')&(' + ex + ')' : '(' + rst + ')|(' + ex + ')')], rg);
        }
      });
    } else {
      b.split(';').forEach(function(s) {
        if (s.includes('<=')) { var sp = s.split('<='); c.gate('DFF', [c.expr(sp[1])], sp[0].trim()); }
      });
    }
    return '';
  });
  na.split(';').forEach(function(r) {
    var s = r.replace(/\s+/g, ' ').trim();
    if (!s || s.startsWith('module ') || s === 'endmodule') return;
    if (s.startsWith('input ')) {
      s.replace(/^input\s+(?:wire\s+|reg\s+)?/, '').split(',').forEach(function(x) {
        if (x.trim() && !clks.has(x.trim())) c.pi(x.trim());
      });
    } else if (s.startsWith('output ')) {
      s.replace(/^output\s+(?:wire\s+|reg\s+)?/, '').split(',').forEach(function(x) {
        if (x.trim()) c.po(x.trim());
      });
    } else if (s.startsWith('assign ')) {
      var sp = s.slice(7).split('='), w = c.expr(sp[1]);
      if (w !== sp[0].trim()) c.gate('BUF', [w], sp[0].trim());
    }
  });
  c.comp();
  return c;
}
