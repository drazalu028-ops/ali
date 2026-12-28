function Sat() {
  this.n = 0;
  this.cl = new Array();
  this.act = new Array();
}
Sat.prototype.v = function() {
  this.n++;
  this.act[this.n] = 1.0;
  return this.n;
};
Sat.prototype.add = function(l) {
  var s = new Set(l);
  var a = Array.from(s);
  for (var i = 0; i < a.length; i++) {
    if (s.has(-a[i])) return;
  }
  for (var j = 0; j < a.length; j++) {
    var idx = Math.abs(a[j]);
    this.act[idx] = (this.act[idx] || 1.0) + 0.5;
  }
  this.cl.push(a);
};
Sat.prototype.and = function(a, b, o) {
  this.add([-a, -b, o]);
  this.add([a, -o]);
  this.add([b, -o]);
};
Sat.prototype.or = function(a, b, o) {
  this.add([a, b, -o]);
  this.add([-a, o]);
  this.add([-b, o]);
};
Sat.prototype.not = function(a, o) {
  this.add([-a, -o]);
  this.add([a, o]);
};
Sat.prototype.xor = function(a, b, o) {
  this.add([-a, -b, -o]);
  this.add([a, b, -o]);
  this.add([a, -b, o]);
  this.add([-a, b, o]);
};
Sat.prototype.solve = function(ms) {
  ms = ms || 3000;
  for (var k = 0; k < this.cl.length; k++) {
    if (this.cl[k].length === 0) return { st: 'UNSAT' };
  }
  var t0 = performance.now();
  var N = this.n;
  var C = this.cl;
  var ACT = this.act;

  function up(a) {
    var cur = new Int8Array(a);
    var ch = true;
    while (ch) {
      if (performance.now() - t0 > ms) return { st: 'TO' };
      ch = false;
      for (var i = 0; i < C.length; i++) {
        var c = C[i];
        var u = 0;
        var cnt = 0;
        var ok = false;
        for (var j = 0; j < c.length; j++) {
          var l = c[j];
          var v = cur[Math.abs(l)];
          if (v !== 0) {
            if ((l > 0 && v === 1) || (l < 0 && v === -1)) {
              ok = true;
              break;
            }
          } else {
            u = l;
            cnt++;
            if (cnt > 1) break;
          }
        }
        if (ok) continue;
        if (cnt === 0) {
          for (var b = 0; b < c.length; b++) {
            ACT[Math.abs(c[b])] += 1.5;
          }
          return { st: 'UNSAT' };
        }
        if (cnt === 1) {
          cur[Math.abs(u)] = u > 0 ? 1 : -1;
          ch = true;
        }
      }
    }
    return { st: 'OK', cur: cur };
  }

  function dp(a) {
    if (performance.now() - t0 > ms) return { st: 'TO' };
    var r = up(a);
    if (r.st !== 'OK') return { st: r.st };
    var bv = 0;
    var bestScore = -1;
    for (var v = N; v >= 1; v--) {
      if (r.cur[v] === 0 && ACT[v] > bestScore) {
        bestScore = ACT[v];
        bv = v;
      }
    }
    if (bv === 0) {
      var m = {};
      for (var v2 = 1; v2 <= N; v2++) {
        m[v2] = (r.cur[v2] === 1);
      }
      return { st: 'SAT', m: m };
    }
    var vals = [1, -1];
    for (var vi = 0; vi < 2; vi++) {
      var nx = new Int8Array(r.cur);
      nx[bv] = vals[vi];
      var d = dp(nx);
      if (d.st === 'SAT' || d.st === 'TO') return d;
    }
    return { st: 'UNSAT' };
  }

  return dp(new Int8Array(N + 1));
};
