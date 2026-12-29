function drawW(c, tr, tw, bc) {
  var cv = document.getElementById('wc');
  if (!cv) return;
  cv.style.direction = 'ltr';
  var sigs = Array.from(new Set(c.pis.concat(c.dff.map(function(d) { return d.o; }), c.pos)));
  var rh = 30, lp = 85, cw = 48;
  cv.width = Math.max(320, lp + tr.length * cw + 20);
  cv.height = Math.max(150, sigs.length * rh + 25);
  var ctx = cv.getContext('2d');
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.font = 'bold 11px monospace';
  for (var t = 0; t < tr.length; t++) {
    var x = lp + t * cw;
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, cv.height); ctx.stroke();
    ctx.fillStyle = (t + 1 === bc) ? '#f43f5e' : '#94a3b8';
    ctx.fillText('C' + (t + 1), x + 12, 13);
  }
  sigs.forEach(function(s, i) {
    var y0 = 25 + i * rh, tg = (s === tw);
    ctx.fillStyle = tg ? '#fda4af' : '#e2e8f0';
    ctx.fillText(s.slice(0, 11), 6, y0 + 15);
    ctx.strokeStyle = tg ? '#f43f5e' : '#38bdf8';
    ctx.lineWidth = tg ? 2.5 : 1.8;
    ctx.beginPath();
    for (var t = 0; t < tr.length; t++) {
      var v = tr[t][s] ? 1 : 0, x1 = lp + t * cw, y = v ? y0 + 4 : y0 + 20;
      if (t === 0) ctx.moveTo(x1, y); else ctx.lineTo(x1, y);
      ctx.lineTo(x1 + cw, y);
    }
    ctx.stroke();
  });
}

function drawNet(c, hCoi, shd, tw) {
  var cv = document.getElementById('sc');
  if (!cv) return;
  cv.style.direction = 'ltr';
  var ns = c.pis.concat(Object.keys(c.g).filter(function(k) { return !k.startsWith('aux'); }));
  var pos = {};
  cv.width = Math.max(340, ns.length * 75);
  cv.height = 210;
  var ctx = cv.getContext('2d');
  ctx.fillStyle = '#070a12';
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.font = '10px monospace';
  ns.forEach(function(n, i) {
    pos[n] = { x: 40 + i * 70, y: c.pis.includes(n) ? 35 : (c.g[n] && c.g[n].t === 'DFF' ? 105 : 175) };
  });
  Object.values(c.g).forEach(function(g) {
    if (!pos[g.o]) return;
    g.ins.forEach(function(i) {
      if (pos[i]) {
        ctx.strokeStyle = (hCoi.has(g.o) && hCoi.has(i)) ? '#f43f5e' : '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(pos[i].x, pos[i].y); ctx.lineTo(pos[g.o].x, pos[g.o].y); ctx.stroke();
      }
    });
  });
  ns.forEach(function(n) {
    var p = pos[n];
    ctx.fillStyle = (n === tw) ? '#881337' : shd.has(n) ? '#78350f' : '#0f172a';
    ctx.strokeStyle = (n === tw) ? '#f43f5e' : shd.has(n) ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.fillRect(p.x - 30, p.y - 12, 60, 24);
    ctx.strokeRect(p.x - 30, p.y - 12, 60, 24);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText((c.g[n] ? n + '(' + c.g[n].t + ')' : n).slice(0, 10), p.x, p.y + 4);
  });
}

window.addEventListener('load', function() {
  if (typeof runAudit === 'function') setTimeout(runAudit, 200);
});
