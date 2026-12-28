const $ = (id) => document.getElementById(id);

const saveOff = () => {
  const blob = new Blob([document.documentElement.outerHTML], { type: 'text/html' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'EDA_Pro.html';
  a.click();
};

const sw = (id, b) => {
  document.querySelectorAll('.pane,.tab').forEach((x) => x.classList.remove('act'));
  $(id).classList.add('act');
  b.classList.add('act');
};

const upF = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = (v) => { $('ed').value = v.target.result; };
  r.readAsText(f);
};

const PRES = {
  t7: "module secure_fsm_trojan(\n input clk, input rst, input trigger_in, input data_in,\n output reg alarm_out, output wire valid_out\n);\n reg c0, c1, c2;\n wire n0, n1, n2, trojan_hit, shadow_dead;\n assign valid_out = data_in ^ c0;\n assign n0 = trigger_in & ~c0;\n assign n1 = trigger_in & (c0 ^ c1);\n assign n2 = trigger_in & (c2 ^ (c0 & c1));\n always @(posedge clk) begin\n  if (rst) begin c0 <= 1'b0; c1 <= 1'b0; c2 <= 1'b0; alarm_out <= 1'b0; end\n  else begin c0 <= n0; c1 <= n1; c2 <= n2; alarm_out <= trojan_hit; end\n end\n assign trojan_hit = c2 & c1 & ~c0;\n assign shadow_dead = data_in & ~data_in;\nendmodule",
  d16: "module subtle_trojan_alu(\n input clk, input rst, input a, input b, input k0, input k1, input k2, input k3,\n output wire y_out, output reg alarm_out\n);\n wire rare_cond, shadow_leak, p1, p2;\n assign p1 = a ^ b;\n assign y_out = p1 & ~rst;\n assign p2 = k0 & k1 & k2 & k3 & a & ~b;\n assign rare_cond = p2 & p1;\n assign shadow_leak = (k0 ^ k3) & (k1 & k2);\n always @(posedge clk) begin\n  if (rst) alarm_out <= 1'b0; else alarm_out <= rare_cond;\n end\nendmodule"
};

const loadPre = (k) => {
  $('ed').value = PRES[k];
  $('tw').value = 'alarm_out';
  runAudit();
};

class Sat {
  constructor() {
    this.n = 0;
    this.cl = new Array();
  }
  v() { return ++this.n; }
  add(l) {
    const s = new Set(l);
    for (const x of s) if (s.has(-x)) return;
    this.cl.push(Array.from(s));
  }
  and(a, b, o) { this.add([-a, -b, o]); this.add([a, -o]); this.add([b, -o]); }
  or(a, b, o) { this.add([a, b, -o]); this.add([-a, o]); this.add([-b, o]); }
  not(a, o) { this.add([-a, -o]); this.add([a, o]); }
  xor(a, b, o) { this.add([-a, -b, -o]); this.add([a, b, -o]); this.add([a, -b, o]); this.add([-a, b, o]); }
  solve(ms = 2000) {
    for (const c of this.cl) if (!c.length) return { st: 'UNSAT' };
    const t0 = performance.now(), N = this.n, C = this.cl;
    const up = (a) => {
      const cur = new Int8Array(a);
      let ch = true;
      while (ch) {
        if (performance.now() - t0 > ms) return { st: 'TO' };
        ch = false;
        for (let i = 0; i < C.length; i++) {
          const c = C[i];
          let u = 0, cnt = 0, ok = false;
          for (let j = 0; j < c.length; j++) {
            const l = c[j], v = cur[Math.abs(l)];
            if (v) {
              if ((l > 0 && v === 1) || (l < 0 && v === -1)) { ok = true; break; }
            } else {
              u = l;
              if (++cnt > 1) break;
            }
          }
          if (ok) continue;
          if (!cnt) return { st: 'UNSAT' };
          if (cnt === 1) { cur[Math.abs(u)] = u > 0 ? 1 : -1; ch = true; }
        }
      }
      return { st: 'OK', cur };
    };
    const dp = (a) => {
      if (performance.now() - t0 > ms) return { st: 'TO' };
      const r = up(a);
      if (r.st !== 'OK') return { st: r.st };
      let bv = 0;
      for (let v = 1; v <= N; v++) if (!r.cur[v]) { bv = v; break; }
      if (!bv) {
        const m = {};
        for (let v = 1; v <= N; v++) m[v] = r.cur[v] === 1;
        return { st: 'SAT', m };
      }
      for (const val of [1, -1]) {
        const nx = new Int8Array(r.cur);
        nx[bv] = val;
        const d = dp(nx);
        if (d.st === 'SAT' || d.st === 'TO') return d;
      }
      return { st: 'UNSAT' };
    };
    return dp(new Int8Array(N + 1));
  }
}

class Ckt {
  constructor() {
    this.pis = new Array();
    this.pos = new Array();
    this.g = {};
    this.w = new Set();
    this.dff = new Array();
    this.ord = new Array();
    this.aid = 0;
  }
  pi(x) { if (!this.pis.includes(x)) { this.pis.push(x); this.w.add(x); } }
  po(x) { if (!this.pos.includes(x)) { this.pos.push(x); this.w.add(x); } }
  gate(t, ins, o) {
    if (this.g[o]) return o;
    const n = { t: t.toUpperCase(), ins: Array.from(ins), o };
    this.g[o] = n;
    this.w.add(o);
    ins.forEach((i) => this.w.add(i));
    if (n.t === 'DFF') this.dff.push(n);
    return o;
  }
  aux() { return 'aux' + (++this.aid); }
  expr(s) {
    s = s.trim();
    while (s.startsWith('(') && s.endsWith(')')) {
      let d = 0, ok = true;
      for (let i = 0; i < s.length; i++) {
        if (s[i] === '(') d++;
        else if (s[i] === ')') d--;
        if (!d && i < s.length - 1) { ok = false; break; }
      }
      if (ok) s = s.slice(1, -1).trim();
      else break;
    }
    const ops = [['|', 'OR'], ['^', 'XOR'], ['&', 'AND']];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k][0], gt = ops[k][1];
      let d = 0, p = new Array(), l = 0;
      for (let i = 0; i < s.length; i++) {
        if (s[i] === '(') d++;
        else if (s[i] === ')') d--;
        else if (!d && s[i] === op) { p.push(s.slice(l, i)); l = i + 1; }
      }
      if (p.length) {
        p.push(s.slice(l));
        return this.gate(gt, p.map((x) => this.expr(x)), this.aux());
      }
    }
    if (s.startsWith('~') || s.startsWith('!')) return this.gate('NOT', [this.expr(s.slice(1))], this.aux());
    if (s === "1'b0" || s === '0') return this.gate('C0', new Array(), this.aux());
    if (s === "1'b1" || s === '1') return this.gate('C1', new Array(), this.aux());
    return s;
  }
  comp() {
    for (const x of this.w) if (!this.pis.includes(x) && !this.g[x]) this.pi(x);
    const cb = Object.values(this.g).filter((x) => x.t !== 'DFF'), deg = {}, adj = {};
    cb.forEach((x) => {
      deg[x.o] = 0;
      x.ins.forEach((i) => {
        if (this.g[i] && this.g[i].t !== 'DFF') {
          deg[x.o]++;
          (adj[i] = adj[i] || new Array()).push(x.o);
        }
      });
    });
    const q = Object.keys(deg).filter((k) => !deg[k]);
    while (q.length) {
      const c = q.shift();
      this.ord.push(this.g[c]);
      (adj[c] || new Array()).forEach((n) => { if (!--deg[n]) q.push(n); });
    }
    if (this.ord.length !== cb.length) throw new Error('Combinational Loop');
  }
  coi(ts) {
    const v = new Set(ts), q = Array.from(ts);
    while (q.length) {
      const x = q.shift(), g = this.g[x];
      if (g) g.ins.forEach((i) => { if (!v.has(i)) { v.add(i); q.push(i); } });
    }
    return v;
  }
  crit() {
    const d = {};
    this.w.forEach((x) => { d[x] = 0; });
    this.ord.forEach((g) => {
      let m = 0;
      g.ins.forEach((i) => { if (d[i] > m) m = d[i]; });
      d[g.o] = m + 1;
    });
    return Math.max(0, ...Object.values(d));
  }
  static parse(code) {
    const c = new Ckt(), clks = new Set(['clk', 'clock', 'CLK', 'CLOCK']);
    if (code.includes('INPUT(')) {
      code.split('\n').forEach((r) => {
        const l = r.split('#')[0].trim();
        if (!l) return;
        if (l.toUpperCase().startsWith('INPUT(')) c.pi(l.slice(6, -1).trim());
        else if (l.toUpperCase().startsWith('OUTPUT(')) c.po(l.slice(7, -1).trim());
        else if (l.includes('=')) {
          const sp = l.split('='), p = sp[1].indexOf('(');
          c.gate(sp[1].slice(0, p).trim(), sp[1].slice(p + 1, sp[1].lastIndexOf(')')).split(',').map((x) => x.trim()), sp[0].trim());
        }
      });
      c.compile();
      return c;
    }
    const cl = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
    const mm = cl.match(/module\s+\w+\s*\(([\s\S]*?)\)\s*;/);
    if (mm) {
      mm[1].split(',').forEach((p) => {
        const k = p.trim().split(/\s+/), n = k[k.length - 1];
        if (p.includes('input') && !clks.has(n)) c.pi(n);
        else if (p.includes('output')) c.po(n);
      });
    }
    const na = cl.replace(/always\s*@\s*\(\s*posedge\s+(\w+)\s*\)\s*(?:begin([\s\S]*?)end|([^;]+;))/g, (_, ck, b1, b2) => {
      clks.add(ck);
      const b = (b1 || b2 || '').trim();
      const ie = b.match(/if\s*\(\s*(~?\w+)\s*\)\s*(?:begin([\s\S]*?)end|([^;]+;))\s*else\s*(?:begin([\s\S]*?)end|([^;]+;))/);
      if (ie) {
        const rst = ie[1].trim(), rb = (ie[2] || ie[3] || '').trim(), nb = (ie[4] || ie[5] || '').trim(), nm = {};
        nb.split(';').forEach((s) => { if (s.includes('<=')) { const sp = s.split('<='); nm[sp[0].trim()] = sp[1].trim(); } });
        rb.split(';').forEach((s) => {
          if (s.includes('<=')) {
            const sp = s.split('<='), rg = sp[0].trim(), ex = nm[rg] || rg;
            c.gate('DFF', [c.expr(sp[1].includes('0') ? `(~${rst})&(${ex})` : `(${rst})|(${ex})`)], rg);
          }
        });
      } else {
        b.split(';').forEach((s) => { if (s.includes('<=')) { const sp = s.split('<='); c.gate('DFF', [c.expr(sp[1])], sp[0].trim()); } });
      }
      return '';
    });
    na.split(';').forEach((r) => {
      const s = r.replace(/\s+/g, ' ').trim();
      if (!s || s.startsWith('module ') || s === 'endmodule') return;
      if (s.startsWith('input ')) s.replace(/^input\s+(?:wire\s+|reg\s+)?/, '').split(',').forEach((x) => { if (x.trim() && !clks.has(x.trim())) c.pi(x.trim()); });
      else if (s.startsWith('output ')) s.replace(/^output\s+(?:wire\s+|reg\s+)?/, '').split(',').forEach((x) => { if (x.trim()) c.po(x.trim()); });
      else if (s.startsWith('assign ')) {
        const sp = s.slice(7).split('='), w = c.expr(sp[1]);
        if (w !== sp[0].trim()) c.gate('BUF', [w], sp[0].trim());
      }
    });
    c.compile();
    return c;
  }
}

const sim = (c, seq) => {
  let st = {};
  c.dff.forEach((d) => { st[d.o] = 0; });
  return seq.map((sp) => {
    const w = {};
    c.pis.forEach((p) => { w[p] = (sp[p] || 0) & 1; });
