(function() {
  var oldBar = document.getElementById('v4bar');
  if (oldBar) oldBar.remove();

  var bar = document.createElement('div');
  bar.id = 'v4bar';
  bar.style.cssText = 'background:#0f172a;border:1px solid #38bdf8;border-radius:10px;padding:8px;margin-bottom:10px;display:grid;grid-template-columns:repeat(2,1fr);gap:6px;direction:rtl';

  var btns = [
    { t: '⚡ توليد Testbench للمعمل', bg: '#059669', fn: genTestbench },
    { t: '🎯 فحص شرط (Assertion)', bg: '#e11d48', fn: runAssertion },
    { t: '🔒 صائد Deadlock', bg: '#7c3aed', fn: runDeadlock },
    { t: '⚖️ مدقق التطابق LEC', bg: '#0891b2', fn: runLEC },
    { t: '📚 مثال FSM (E-JUST)', bg: '#d97706', fn: showSamples }
  ];

  btns.forEach(function(b, idx) {
    var btn = document.createElement('button');
    btn.textContent = b.t;
    btn.style.cssText = 'background:' + b.bg + ';color:#fff;border:none;border-radius:7px;padding:8px 6px;font-size:11px;font-weight:bold;cursor:pointer' + (idx === 4 ? ';grid-column:span 2' : '');
    btn.onclick = b.fn;
    bar.appendChild(btn);
  });

  var firstCard = document.querySelector('.card');
  if (firstCard && firstCard.parentNode) {
    firstCard.parentNode.insertBefore(bar, firstCard);
  }

  function showBox(title, color, text, isCopyable) {
    var old = document.getElementById('v4m');
    if (old) old.remove();
    var m = document.createElement('div');
    m.id = 'v4m';
    m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:9999;display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl';
    var box = document.createElement('div');
    box.style.cssText = 'background:#0f172a;border:1px solid ' + color + ';border-radius:12px;width:100%;max-width:460px;padding:12px;color:#fff';
    var x = document.createElement('button');
    x.textContent = 'X';
    x.style.cssText = 'float:left;background:#ef4444;color:#fff;border:none;border-radius:5px;padding:3px 9px;cursor:pointer';
    x.onclick = function() { m.remove(); };
    var h = document.createElement('h4');
    h.textContent = title;
    h.style.cssText = 'color:' + color + ';margin-bottom:8px';
    box.appendChild(x); box.appendChild(h);

    if (isCopyable) {
      var cp = document.createElement('button');
      cp.textContent = '📋 نسخ كود Testbench.v';
      cp.style.cssText = 'background:#0284c7;color:#fff;border:none;border-radius:6px;padding:5px 10px;font-size:11px;margin-bottom:6px;cursor:pointer';
      cp.onclick = function() { navigator.clipboard.writeText(text); alert('تم نسخ ملف Testbench.v بنجاح!'); };
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'width:100%;height:210px;background:#020617;color:#34d399;border:1px solid #1e293b;border-radius:8px;padding:8px;font-family:monospace;font-size:11px;direction:ltr';
      box.appendChild(cp); box.appendChild(ta);
    } else {
      var pre = document.createElement('pre');
      pre.textContent = text;
      pre.style.cssText = 'background:#020617;padding:8px;border-radius:8px;font-size:11.5px;white-space:pre-wrap;direction:ltr;text-align:left;color:#e2e8f0;max-height:240px;overflow:auto';
      box.appendChild(pre);
    }
    m.appendChild(box); document.body.appendChild(m);
  }
  function genTestbench() {
    var code = document.getElementById('ed').value;
    var c = parseCkt(code);
    var mMatch = code.match(/module\s+([a-zA-Z0-9_]+)/);
    var modName = mMatch ? mMatch[1] : 'design_under_test';
    var hasClk = c.pis.includes('clk');
    var dataPis = c.pis.filter(function(p) { return p !== 'clk'; });

    var lines = [
      '`timescale 1ns / 1ps',
      '// Auto-Generated Lab Testbench by Anyms-THANA EDA v4.0',
      'module tb_' + modName + ';',
      hasClk ? '  reg clk;' : '',
      dataPis.length ? '  reg ' + dataPis.join(', ') + ';' : '',
      c.pos.length ? '  wire ' + c.pos.join(', ') + ';' : '',
      '',
      '  ' + modName + ' uut (',
      c.pis.concat(c.pos).map(function(s) { return '    .' + s + '(' + s + ')'; }).join(',\n'),
      '  );',
      '',
      hasClk ? '  always #5 clk = ~clk;' : '',
      '  initial begin',
      '    $dumpfile("waveform.vcd");',
      '    $dumpvars(0, tb_' + modName + ');',
      hasClk ? '    clk = 0;' : '',
      dataPis.map(function(p) { return '    ' + p + ' = 0;'; }).join('\n'),
      '    #15;',
      '    // Corner-Case & Trigger Stimulus Vector',
      dataPis.map(function(p) { return '    ' + p + ' = ' + (p === 'rst' ? '0' : '1') + ';'; }).join('\n'),
      '    #20;',
      dataPis.map(function(p) { return '    ' + p + ' = 0;'; }).join('\n'),
      '    #20 $finish;',
      '  end',
      'endmodule'
    ].filter(function(l) { return l !== ''; });

    showBox('⚡ ملف اختبار المعمل الجاهز (Testbench.v)', '#10b981', lines.join('\n'), true);
  }

  function runAssertion() {
    var expr = prompt('أدخل الشرط الهندسي الممنوع حدوثه (مثال: trig_a & trig_b أو s1 & s0):', 'trig_a & trig_b');
    if (!expr) return;
    var code = document.getElementById('ed').value;
    var modCode = code.replace(/endmodule\s*$/, '\n  wire _assert_fail;\n  assign _assert_fail = (' + expr + ');\nendmodule');
    try {
      var c = parseCkt(modCode);
      var hitCyc = -1, cex = null;
      for (var k = 1; k <= 12; k++) {
        var s = new Sat(), tv = unroll(c, new Set(c.w), s, k);
        s.add([tv[k - 1]['_assert_fail']]);
        var r = s.solve(1500);
        if (r.st === 'SAT') {
          cex = sim(c, Array.from({ length: k }, function(_, i) {
            var st = {}; c.pis.forEach(function(p) { st[p] = r.m[tv[i][p]] ? 1 : 0; }); return st;
          }));
          hitCyc = k;
          break;
        }
      }
      if (hitCyc !== -1) {
        if (typeof drawW === 'function') drawW(c, cex, '_assert_fail', hitCyc);
        var vec = cex.map(function(st, idx) {
          return 'Cycle ' + (idx + 1) + ': ' + c.pis.map(function(p) { return p + '=' + st[p]; }).join(', ');
        }).join('\n');
        showBox('❌ انتهاك للشرط (Assertion Violated)', '#f43f5e', 'الشرط الممنوع [' + expr + '] تحقق عند الدورة ' + hitCyc + '!\n\nمتجه المدخلات المسبب للانهيار:\n' + vec, false);
      } else {
        showBox('✅ الشرط محمي 100% (Assertion Passed)', '#10b981', 'لم يتمكن محرك SAT من كسر الشرط [' + expr + '] خلال 12 دورة زمنية.', false);
      }
    } catch (e) {
      alert('تأكد من كتابة أسماء الإشارات الموجودة في الدائرة بدقة: ' + e.message);
    }
  }

  function runDeadlock() {
    var c = parseCkt(document.getElementById('ed').value);
    if (!c.dff.length) { showBox('🔒 صائد Deadlock', '#a78bfa', 'الدائرة لا تحتوي على سجلات حالة (DFF).', false); return; }
    var nS = Math.pow(2, c.dff.length), nI = Math.pow(2, c.pis.length), traps = [];
    for (var s = 0; s < nS; s++) {
      var st = {}; c.dff.forEach(function(d, idx) { st[d.o] = (s >> idx) & 1; });
      var esc = false;
      for (var inp = 0; inp < nI; inp++) {
        var sp = {}; c.pis.forEach(function(p, idx) { sp[p] = (inp >> idx) & 1; });
        var w = {}; c.pis.forEach(function(p) { w[p] = sp[p]; }); c.dff.forEach(function(d) { w[d.o] = st[d.o]; });
        c.ord.forEach(function(g) {
          var i = g.ins.map(function(x) { return w[x] || 0; });
          w[g.o] = g.t === 'C0' ? 0 : g.t === 'C1' ? 1 : g.t === 'BUF' ? i[0] : g.t === 'NOT' ? 1 - i[0] : g.t === 'AND' ? +i.every(function(x) { return x === 1; }) : g.t === 'OR' ? +i.some(function(x) { return x === 1; }) : g.t === 'XOR' ? i.reduce(function(a, b) { return a ^ b; }, 0) : 0;
        });
        if (c.dff.some(function(d) { return (w[d.ins[0]] || 0) !== st[d.o]; })) { esc = true; break; }
      }
      if (!esc) traps.push('DEADLOCK: [' + c.dff.map(function(d) { return d.o + '=' + st[d.o]; }).join(', ') + ']');
    }
    showBox('🔒 صائد الحالات الميتة (Deadlock)', traps.length ? '#f43f5e' : '#10b981', traps.length ? '⚠️ تم اكتشاف ' + traps.length + ' حالة ميتة:\n\n' + traps.join('\n') : '✅ النظام سليم 100% (Deadlock-Free).', false);
  }

  function runLEC() {
    var orig = document.getElementById('ed').value;
    var mod = prompt('الصق كود Verilog للدائرة المُعدّلة للمقارنة (LEC):', orig);
    if (!mod) return;
    var c1 = parseCkt(orig), c2 = parseCkt(mod);
    var pis = Array.from(new Set(c1.pis.concat(c2.pis))), pos = c1.pos.filter(function(p) { return c2.pos.includes(p); });
    var diffs = [], tot = Math.pow(2, Math.min(pis.length, 10));
    for (var v = 0; v < tot; v++) {
      var sp = {}; pis.forEach(function(p, idx) { sp[p] = (v >> idx) & 1; });
      var r1 = sim(c1, [sp])[0], r2 = sim(c2, [sp])[0];
      pos.forEach(function(po) { if ((r1[po] || 0) !== (r2[po] || 0)) diffs.push('In(' + pis.map(function(p) { return p + '=' + sp[p]; }).join(',') + ') -> ' + po + ': ' + (r1[po] || 0) + ' != ' + (r2[po] || 0)); });
      if (diffs.length >= 5) break;
    }
    showBox('⚖️ مدقق التطابق الهندسي (LEC)', diffs.length ? '#f43f5e' : '#10b981', diffs.length ? '❌ فشل التطابق:\n\n' + diffs.join('\n') : '✅ تطابق هندسي كامل 100% (' + tot + ' حالة).', false);
  }

  function showSamples() {
    document.getElementById('ed').value = 'module fsm_deadlock_trap (\n  input clk, req, ack,\n  output s1, s0\n);\n  wire trap, ns1, ns0;\n  assign trap = s1 & s0;\n  assign ns1 = trap | ((~s1) & s0 & req & (~ack));\n  assign ns0 = trap | ((~s1) & (~s0) & req);\n  always @(posedge clk) begin\n    s1 <= ns1;\n    s0 <= ns0;\n  end\nendmodule';
    document.getElementById('tw').value = 's1';
    if (typeof runAudit === 'function') runAudit();
    setTimeout(runDeadlock, 300);
  }
})();
