function drawW(c, tr, tw, bc) {
  var cv = document.getElementById("wc");
  if (!cv) {
    var card = document.querySelectorAll(".card")[1];
    if (card) {
      cv = document.createElement("canvas");
      cv.id = "wc";
      cv.style.cssText = "background:#070a12;border:1px solid #1e293b;border-radius:8px;display:block;margin:8px auto 0;max-width:100%";
      card.appendChild(cv);
    }
  }
  if (!cv || !c || !tr || !tr.length) return;
  var sigs = Array.from(new Set(c.pis.concat(c.dff.map(function(d){return d.o}), c.pos)));
  var rh = 28, lp = 85, cw = 45;
  cv.width = Math.max(310, lp + tr.length * cw + 15);
  cv.height = Math.max(140, sigs.length * rh + 25);
  var ctx = cv.getContext("2d");
  ctx.fillStyle = "#070a12";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.font = "bold 11px monospace";
  for (var t = 0; t < tr.length; t++) {
    var x = lp + t * cw;
    ctx.strokeStyle = "#1e293b";
    ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, cv.height); ctx.stroke();
    ctx.fillStyle = (t + 1 === bc) ? "#f43f5e" : "#94a3b8";
    ctx.fillText("C" + (t + 1), x + 12, 13);
  }
  sigs.forEach(function(s, i) {
    var y0 = 24 + i * rh, tg = (s === tw);
    ctx.fillStyle = tg ? "#fda4af" : "#e2e8f0";
    ctx.fillText(s.slice(0, 10), 6, y0 + 15);
    ctx.strokeStyle = tg ? "#f43f5e" : "#38bdf8";
    ctx.lineWidth = tg ? 2.4 : 1.8;
    ctx.beginPath();
    for (var t = 0; t < tr.length; t++) {
      var v = tr[t][s] ? 1 : 0, x1 = lp + t * cw, y = v ? y0 + 4 : y0 + 19;
      if (t === 0) ctx.moveTo(x1, y); else ctx.lineTo(x1, y);
      ctx.lineTo(x1 + cw, y);
    }
    ctx.stroke();
  });
}

(function() {
  var origRun = window.runAudit;
  window.runAudit = function() {
    if (typeof origRun === "function") origRun();
    try {
      var c = parseCkt(document.getElementById("ed").value);
      var tw = document.getElementById("tw").value.trim();
      var seq = Array.from({length: 8}, function(_, i) {
        var s = {}; c.pis.forEach(function(p) { s[p] = p === "rst" ? 0 : ((i > 0 && p.includes("trig")) ? 1 : (i % 2)); });
        return s;
      });
      drawW(c, sim(c, seq), tw, 2);
    } catch (e) {}
  };
  setTimeout(window.runAudit, 400);
})();

