(function(){
  function forceDraw(){
    var cv=document.getElementById("wc");
    if(!cv){
      var cards=document.querySelectorAll(".card");
      var target=cards[cards.length-1]||document.body;
      cv=document.createElement("canvas");
      cv.id="wc";
      cv.style.cssText="background:#070a12;border:1px solid #38bdf8;border-radius:8px;display:block;margin:10px auto;max-width:100%";
      target.appendChild(cv);
    }
    var ed=document.getElementById("ed");
    var twEl=document.getElementById("tw");
    if(!ed||typeof parseCkt!=="function")return;
    try{
      var c=parseCkt(ed.value);
      var tw=twEl?twEl.value.trim():"";
      var sigs=Array.from(new Set(c.pis.concat(c.dff.map(function(d){return d.o}),c.pos)));
      var steps=8,rh=28,lp=85,cw=42;
      cv.width=Math.max(320,lp+steps*cw+15);
      cv.height=Math.max(140,sigs.length*rh+25);
      var ctx=cv.getContext("2d");
      ctx.fillStyle="#070a12";ctx.fillRect(0,0,cv.width,cv.height);
      ctx.font="bold 11px monospace";
      for(var t=0;t<steps;t++){
        var x=lp+t*cw;
        ctx.strokeStyle="#1e293b";ctx.beginPath();ctx.moveTo(x,18);ctx.lineTo(x,cv.height);ctx.stroke();
        ctx.fillStyle=(t===1)?"#f43f5e":"#94a3b8";ctx.fillText("C"+(t+1),x+10,13);
      }
      var trace=[];
      var st={};c.dff.forEach(function(d){st[d.o]=0});
      for(var t=0;t<steps;t++){
        var w={};
        c.pis.forEach(function(p){w[p]=(p==="clk")?(t%2):(p==="rst"?0:(t>=1?1:0))});
        c.dff.forEach(function(d){w[d.o]=st[d.o]});
        c.ord.forEach(function(g){
          var i=g.ins.map(function(k){return w[k]||0});
          w[g.o]=g.t==="C0"?0:g.t==="C1"?1:g.t==="BUF"?i[0]:g.t==="NOT"?1-i[0]:g.t==="AND"?+i.every(function(v){return v===1}):g.t==="OR"?+i.some(function(v){return v===1}):g.t==="XOR"?i.reduce(function(a,b){return a^b},0):0;
        });
        var nx={};c.dff.forEach(function(d){nx[d.o]=w[d.ins[0]]||0});st=nx;
        trace.push(w);
      }
      sigs.forEach(function(s,i){
        var y0=24+i*rh,tg=(s===tw);
        ctx.fillStyle=tg?"#fda4af":"#e2e8f0";ctx.fillText(s.slice(0,10),6,y0+15);
        ctx.strokeStyle=tg?"#f43f5e":"#38bdf8";ctx.lineWidth=tg?2.4:1.8;
        ctx.beginPath();
        for(var t=0;t<steps;t++){
          var v=trace[t][s]?1:0,x1=lp+t*cw,y=v?y0+4:y0+19;
          if(t===0)ctx.moveTo(x1,y);else ctx.lineTo(x1,y);
          ctx.lineTo(x1+cw,y);
        }
        ctx.stroke();
      });
    }catch(e){}
  }
  window.drawW=forceDraw;
  window.renderWave=forceDraw;
  setInterval(forceDraw,1500);
})();
