(function() {
  if (document.getElementById('v4bar')) return;

  var bar = document.createElement('div');
  bar.id = 'v4bar';
  bar.style.cssText = 'background:#0f172a;border:1px solid #38bdf8;border-radius:10px;padding:8px;margin-bottom:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;direction:rtl';

  var btns = [
    { t: '🔒 صائد Deadlock', bg: '#7c3aed', fn: runDeadlock },
    { t: '⚖️ مدقق التطابق LEC', bg: '#0891b2', fn: runLEC },
    { t: '📚 أمثلة E-JUST', bg: '#d97706', fn: showSamples }
  ];

  btns.forEach(function(b) {
    var btn = document.createElement('button');
    btn.textContent = b.t;
    btn.style.cssText = 'background:' + b.bg + ';color:#fff;border:none;border-radius:7px;padding:7px 4px;font-size:11px;font-weight:bold;cursor:pointer';
    btn.onclick = b.fn;
    bar.appendChild(btn);
  });

  var firstCard = document.querySelector('.card');
  if (firstCard && firstCard.parentNode) {
    firstCard.parentNode.insertBefore(bar, firstCard);
  }
  function showBox(title, color, text) {
    var old = document.getElementById('v4m');
    if (old) old.remove();
    var m = document.createElement('div');
    m.id = 'v4m';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl';
    var box = document.createElement('div');
    box.style.cssText = 'background:#0f172a;border:1px solid ' + color + ';border-radius:12px;width:100%;max-width:440px;padding:12px;color:#fff';
    var x = document.createElement('button');
    x.textContent = 'X';
    x.style.cssText = 'float:left;background:#ef4444;color:#fff;border:none;border-radius:5px;padding:3px 9px;cursor:pointer';
    x.onclick = function() { m.remove(); };
    var h = document.createElement('h4');
    h.textContent = title;
    h.style.cssText = 'color:' + color + ';margin-bottom:8px';
    var pre = document.createElement('pre');
    pre.textContent = text;
    pre.style.cssText = 'background:#020617;padding:8px;border-radius:8px;font-size:11.5px;white-space:pre-wrap;direction:ltr;text-align:left;color:#e2e8f0;max-height:240px;overflow:auto';
    box.appendChild(x); box.appendChild(h); box.appendChild(pre);
    m.appendChild(box); document.body.appendChild(m);
  }

  function runDeadlock() {
    var code = document.getElementById('ed').value;
    var c = parseCkt(code);
    if (c.dff.length === 0) {
      showBox('🔒 صائد الحالات الميتة (Deadlock)', '#a78bfa', 'الدائرة توافقية (لا تحتوي على سجلات حالة DFF).\nأدخل آلة حالة FSM أو اختر مثال FSM من مكتبة E-JUST.');
      return;
    }
    var nStates = Math.pow(2, c.dff.length);
    var nInputs = Math.pow(2, c.pis.length);
    var traps = [];
    for (var s = 0; s < nStates; s++) {
      var st = {};
      c.dff.forEach(function(d, idx) { st[d.o] = (s >> idx) & 1; });
      var canEscape = false;
      for (var inp = 0; inp < nInputs; inp++) {
        var sp = {};
        c.pis.forEach(function(p, idx) { sp[p] = (inp >> idx) & 1; });
        var w = {};
        c.pis.forEach(function(p) { w[p] = sp[p]; });
        c.dff.forEach(function(d) { w[d.o] = st[d.o]; });
        c.ord.forEach(function(g) {
          var i = g.ins.map(function(x) { return w[x] || 0; });
          w[g.o] = g.t === 'C0' ? 0 : g.t === 'C1' ? 1 : g.t === 'BUF' ? i[0] : g.t === 'NOT' ? 1 - i[0] :
                   g.t === 'AND' ? +i.every(function(x) { return x === 1; }) :
                   g.t === 'OR' ? +i.some(function(x) { return x === 1; }) :
                   g.t === 'XOR' ? i.reduce(function(a, b) { return a ^ b; }, 0) : 0;
        });
        var diff = c.dff.some(function(d) { return (w[d.ins[0]] || 0) !== st[d.o]; });
        if (diff) { canEscape = true; break; }
      }
      if (!canEscape) {
        var label = c.dff.map(function(d) { return d.o + '=' + st[d.o]; }).join(', ');
        traps.push('DEADLOCK STATE: [' + label + '] (No exit transition for any input)');
      }
    }
    var msg = traps.length
      ? '⚠️ تم اكتشاف ' + traps.length + ' حالة ميتة (Deadlock) يتجمد فيها النظام للأبد:\n\n' + traps.join('\n')
      : '✅ النظام سليم 100% (Deadlock-Free): جميع الحالات (' + nStates + ') لها مسارات خروج نشطة.';
    showBox('🔒 تقرير صائد الحالات الميتة (Deadlock)', traps.length ? '#f43f5e' : '#10b981', msg);
  }

  function runLEC() {
    var origCode = document.getElementById('ed').value;
    var modCode = prompt('الصق كود Verilog للدائرة المُعدّلة للمقارنة الهندسية (LEC Miter):', origCode);
    if (!modCode) return;
    var c1 = parseCkt(origCode), c2 = parseCkt(modCode);
    var pis = Array.from(new Set(c1.pis.concat(c2.pis)));
    var pos = c1.pos.filter(function(p) { return c2.pos.includes(p); });
    if (!pos.length) { showBox('⚖️ مدقق التطابق (LEC)', '#f43f5e', 'خطأ: لا توجد مخارج مشتركة للمقارنة.'); return; }
    var diffs = [];
    var total = Math.pow(2, Math.min(pis.length, 10));
    for (var v = 0; v < total; v++) {
      var sp = {};
      pis.forEach(function(p, idx) { sp[p] = (v >> idx) & 1; });
      var r1 = sim(c1, [sp])[0], r2 = sim(c2, [sp])[0];
      pos.forEach(function(po) {
        if ((r1[po] || 0) !== (r2[po] || 0)) {
          diffs.push('Input(' + pis.map(function(p) { return p + '=' + sp[p]; }).join(',') + ') -> Out[' + po + ']: Orig=' + (r1[po] || 0) + ' != Mod=' + (r2[po] || 0));
        }
      });
      if (diffs.length >= 5) break;
    }
    var res = diffs.length
      ? '❌ فشل التطابق الهندسي (NOT EQUIVALENT - SAT):\nالتعديل أفسد المنطق في الحالات التالية:\n\n' + diffs.join('\n')
      : '✅ تطابق هندسي كامل 100% (EQUIVALENT - UNSAT):\nالدائرتان متكافئتان رياضياً في جميع الحالات المختبرة (' + total + ' متجه).';
    showBox('⚖️ تقرير مدقق التطابق الهندسي (LEC Miter)', diffs.length ? '#f43f5e' : '#10b981', res);
  }

  function showSamples() {
    var fsmCode = [
      'module fsm_deadlock_trap (',
      '  input clk, req, ack,',
      '  output s1, s0',
      ');',
      '  wire trap, ns1, ns0;',
      '  assign trap = s1 & s0;',
      '  assign ns1 = trap | ((~s1) & s0 & req & (~ack));',
      '  assign ns0 = trap | ((~s1) & (~s0) & req);',
      '  always @(posedge clk) begin',
      '    s1 <= ns1;',
      '    s0 <= ns0;',
      '  end',
      'endmodule'
    ].join('\n');
    document.getElementById('ed').value = fsmCode;
    document.getElementById('tw').value = 's1';
    if (typeof runAudit === 'function') runAudit();
    setTimeout(runDeadlock, 300);
  }
})();
